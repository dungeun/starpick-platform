import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "@/lib/auth";
import { DatabaseClient } from "@/lib/db/postgres";
import { getJWTSecret, getRefreshSecret } from "@/lib/auth/constants";
import { logger } from "@/lib/logger/production-logger";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  type: "CLIENT" | "ENTERTAINER";
  phone?: string;
  address?: string;
  companyName?: string;
  businessNumber?: string;
}

class AuthServiceClass {
  async login(
    credentials: LoginCredentials,
  ): Promise<{ user: User; token: string; refreshToken: string }> {
    const { email, password } = credentials;

    try {
      // Find user in database using PostgreSQL
      const user = await DatabaseClient.findOne("users", { email });

      if (!user) {
        throw new Error("Invalid credentials");
      }

      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.password);

      if (!isValidPassword) {
        throw new Error("Invalid credentials");
      }

      // Update last login
      await DatabaseClient.query(
        'UPDATE users SET updated_at = $1 WHERE id = $2',
        [new Date(), user.id]
      );

      const token = jwt.sign(
        { userId: user.id.toString(), email: user.email, type: user.type },
        getJWTSecret(),
        { expiresIn: "7d" },
      );

      const refreshToken = jwt.sign({ userId: user.id.toString() }, getRefreshSecret(), {
        expiresIn: "30d",
      });

      return {
        user: {
          id: user.id.toString(),
          email: user.email,
          name: user.name,
          type: user.type as "CLIENT" | "ENTERTAINER" | "ADMIN",
        },
        token,
        refreshToken,
      };
    } catch (error) {
      logger.error("Login error:", error);
      throw new Error("Invalid credentials");
    }
  }

  async register(
    data: RegisterData,
  ): Promise<{ user: User; token: string; refreshToken: string }> {
    const {
      email,
      password,
      name,
      type,
      phone,
      companyName,
      businessNumber,
    } = data;

    try {
      // Check if user already exists
      const existingUser = await DatabaseClient.findOne("users", { email });

      if (existingUser) {
        throw new Error("이미 등록된 이메일입니다.");
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user with PostgreSQL
      const userResult = await DatabaseClient.query(
        `INSERT INTO users (email, password, name, type, phone, created_at, updated_at) 
         VALUES ($1, $2, $3, $4, $5, NOW(), NOW()) 
         RETURNING id, email, name, type, phone`,
        [email, hashedPassword, name, type, phone]
      );
      
      const user = userResult.rows[0];

      // Create profile based on user type
      if (type === "ENTERTAINER") {
        await DatabaseClient.query(
          `INSERT INTO entertainer_profiles (user_id, category, created_at, updated_at) 
           VALUES ($1, 'SINGER', NOW(), NOW())`,
          [user.id]
        );
      } else if (type === "CLIENT") {
        await DatabaseClient.query(
          `INSERT INTO client_profiles (user_id, company_name, business_number, created_at, updated_at) 
           VALUES ($1, $2, $3, NOW(), NOW())`,
          [user.id, companyName || name, businessNumber || '']
        );
      }

      const token = jwt.sign(
        { userId: user.id.toString(), email: user.email, type: user.type },
        getJWTSecret(),
        { expiresIn: "7d" },
      );

      const refreshToken = jwt.sign({ userId: user.id.toString() }, getRefreshSecret(), {
        expiresIn: "30d",
      });

      return {
        user: {
          id: user.id.toString(),
          email: user.email,
          name: user.name,
          type: user.type as "CLIENT" | "ENTERTAINER",
        },
        token,
        refreshToken,
      };
    } catch (error) {
      logger.error("Registration error:", error);
      throw error;
    }
  }

  async refreshToken(
    token: string,
  ): Promise<{ token: string; refreshToken: string }> {
    try {
      const decoded = jwt.verify(token, getRefreshSecret()) as {
        userId: string;
      };

      const newToken = jwt.sign({ userId: decoded.userId }, getJWTSecret(), {
        expiresIn: "7d",
      });

      const newRefreshToken = jwt.sign(
        { userId: decoded.userId },
        getRefreshSecret(),
        { expiresIn: "30d" },
      );

      return { token: newToken, refreshToken: newRefreshToken };
    } catch (error) {
      throw new Error("Invalid refresh token");
    }
  }

  async verifyToken(
    token: string,
  ): Promise<{ userId: string; email: string; type: string }> {
    try {
      return jwt.verify(token, getJWTSecret()) as {
        userId: string;
        email: string;
        type: string;
      };
    } catch (error) {
      throw new Error("Invalid token");
    }
  }

  async validateToken(
    token: string,
  ): Promise<{ userId: string; email: string; type: string; id?: string } | null> {
    try {
      const decoded = jwt.verify(token, getJWTSecret()) as unknown;
      
      // Handle both token formats (some have userId, some have id)
      if (decoded && typeof decoded === 'object') {
        const tokenData = decoded as Record<string, unknown>;
        const userId = (tokenData.userId || tokenData.id) as string;
        
        if (userId) {
          return {
            userId,
            id: userId, // Include both for compatibility
            email: tokenData.email as string,
            type: tokenData.type as string,
          };
        }
      }
      
      return null;
    } catch (error) {
      return null;
    }
  }

  async getUserById(userId: string): Promise<User | null> {
    try {
      const numericId = parseInt(userId, 10);
      if (isNaN(numericId)) {
        logger.error("Invalid user ID:", userId);
        return null;
      }
      
      const user = await DatabaseClient.findOne("users", { id: numericId });

      if (!user) return null;

      return {
        id: user.id.toString(), // ID를 문자열로 반환
        email: user.email,
        name: user.name,
        type: user.type as "CLIENT" | "ENTERTAINER" | "ADMIN",
      };
    } catch (error) {
      logger.error("Error fetching user:", error);
      return null;
    }
  }

  async logout(sessionId: string): Promise<void> {
    logger.info("Logging out session:", sessionId);
  }

  async refreshSession(
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string; user: User }> {
    try {
      const decoded = jwt.verify(refreshToken, getRefreshSecret()) as {
        userId: string;
      };

      const user = await this.getUserById(decoded.userId);
      
      if (!user) {
        throw new Error("User not found");
      }

      const result = await this.refreshToken(refreshToken);
      
      return {
        accessToken: result.token,
        refreshToken: result.refreshToken,
        user,
      };
    } catch (error) {
      throw new Error("Session refresh failed");
    }
  }
}

export const authService = new AuthServiceClass();