import { db, users, User, NewUser } from '@/db';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';

export class UserService {
  // Get user by ID
  static async getUserById(id: number): Promise<User | null> {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    
    return result[0] || null;
  }
  
  // Get user by email
  static async getUserByEmail(email: string): Promise<User | null> {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    
    return result[0] || null;
  }
  
  // Create new user
  static async createUser(data: {
    email: string;
    password: string;
    name: string;
    type: 'ENTERTAINER' | 'CLIENT' | 'ADMIN' | 'INFLUENCER' | 'USER' | 'BUSINESS';
    phone?: string;
  }): Promise<User> {
    // Hash password
    const hashedPassword = await bcrypt.hash(data.password, 10);
    
    const result = await db
      .insert(users)
      .values({
        ...data,
        password: hashedPassword,
      })
      .returning();
    
    return result[0];
  }
  
  // Update user
  static async updateUser(id: number, data: Partial<Omit<NewUser, 'password'>>): Promise<User | null> {
    const result = await db
      .update(users)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    
    return result[0] || null;
  }
  
  // Update password
  static async updatePassword(id: number, newPassword: string): Promise<boolean> {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    await db
      .update(users)
      .set({
        password: hashedPassword,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id));
    
    return true;
  }
  
  // Verify password
  static async verifyPassword(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    
    if (!user) {
      return null;
    }
    
    const isValid = await bcrypt.compare(password, user.password);
    
    if (!isValid) {
      return null;
    }
    
    return user;
  }
  
  // Delete user
  static async deleteUser(id: number): Promise<boolean> {
    await db
      .delete(users)
      .where(eq(users.id, id));
    
    return true;
  }
}