/**
 * API Performance Test Script
 * 마이그레이션된 API 응답 시간 측정
 */

const http = require('http');
const https = require('https');

// Test configuration
const TEST_CONFIG = {
  baseUrl: 'http://localhost',
  port: process.env.PORT || 3001,
  timeout: 10000,
  retries: 3,
  endpoints: [
    {
      path: '/api/campaigns',
      method: 'GET',
      name: 'Campaign List',
      expectedStatus: 200
    },
    {
      path: '/api/campaigns?page=1&limit=10',
      method: 'GET', 
      name: 'Campaign List Paginated',
      expectedStatus: 200
    },
    {
      path: '/api/admin/homepage-sections',
      method: 'GET',
      name: 'Homepage Sections',
      expectedStatus: 401 // Expects auth error, but tests response time
    }
  ]
};

// Performance thresholds in milliseconds
const PERFORMANCE_THRESHOLDS = {
  fast: 200,
  acceptable: 500,
  slow: 1000
};

class APIPerformanceTester {
  constructor() {
    this.results = [];
  }

  log(message, type = 'info') {
    const timestamp = new Date().toISOString().slice(11, 23);
    const icons = { info: 'ℹ️', success: '✅', warning: '⚠️', error: '❌', timing: '⏱️' };
    console.log(`${icons[type]} [${timestamp}] ${message}`);
  }

  async makeRequest(endpoint) {
    return new Promise((resolve) => {
      const url = `${TEST_CONFIG.baseUrl}:${TEST_CONFIG.port}${endpoint.path}`;
      const startTime = Date.now();
      
      const requestModule = url.startsWith('https') ? https : http;
      
      const req = requestModule.request(url, {
        method: endpoint.method,
        headers: {
          'User-Agent': 'API-Performance-Test/1.0',
          'Accept': 'application/json'
        },
        timeout: TEST_CONFIG.timeout
      }, (res) => {
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        
        res.on('end', () => {
          resolve({
            success: true,
            responseTime,
            statusCode: res.statusCode,
            body: body.substring(0, 500), // First 500 chars for debugging
            endpoint: endpoint
          });
        });
      });

      req.on('error', (error) => {
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        resolve({
          success: false,
          responseTime,
          error: error.message,
          endpoint: endpoint
        });
      });

      req.on('timeout', () => {
        req.destroy();
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        resolve({
          success: false,
          responseTime,
          error: 'Request timeout',
          endpoint: endpoint
        });
      });

      req.end();
    });
  }

  async testEndpoint(endpoint, attempt = 1) {
    const result = await this.makeRequest(endpoint);
    
    if (!result.success && attempt < TEST_CONFIG.retries) {
      this.log(`Retry ${attempt + 1}/${TEST_CONFIG.retries} for ${endpoint.name}`, 'warning');
      await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1s before retry
      return this.testEndpoint(endpoint, attempt + 1);
    }

    return result;
  }

  getPerformanceLevel(responseTime) {
    if (responseTime <= PERFORMANCE_THRESHOLDS.fast) return 'fast';
    if (responseTime <= PERFORMANCE_THRESHOLDS.acceptable) return 'acceptable';
    if (responseTime <= PERFORMANCE_THRESHOLDS.slow) return 'slow';
    return 'critical';
  }

  async testAllEndpoints() {
    this.log('🚀 Starting API performance tests...', 'info');
    this.log(`Testing against: ${TEST_CONFIG.baseUrl}:${TEST_CONFIG.port}`, 'info');
    
    // Test server availability first
    this.log('\n🔍 Testing server availability...', 'info');
    
    try {
      const healthResult = await this.makeRequest({
        path: '/',
        method: 'GET',
        name: 'Server Health'
      });
      
      if (healthResult.success) {
        this.log(`Server is responding (${healthResult.responseTime}ms)`, 'success');
      } else {
        this.log('Server is not responding - make sure dev server is running', 'error');
        this.log('Run: npm run dev', 'info');
        return false;
      }
    } catch (error) {
      this.log(`Server availability test failed: ${error.message}`, 'error');
      return false;
    }

    // Test each endpoint
    this.log('\n🎯 Testing API endpoints...', 'info');
    
    for (const endpoint of TEST_CONFIG.endpoints) {
      this.log(`\nTesting: ${endpoint.name} (${endpoint.method} ${endpoint.path})`, 'info');
      
      const result = await this.testEndpoint(endpoint);
      this.results.push(result);
      
      if (result.success) {
        const level = this.getPerformanceLevel(result.responseTime);
        const icon = level === 'fast' ? 'success' : level === 'acceptable' ? 'timing' : 'warning';
        
        this.log(
          `${endpoint.name}: ${result.responseTime}ms (${result.statusCode}) - ${level}`, 
          icon
        );
        
        if (result.statusCode !== endpoint.expectedStatus && endpoint.expectedStatus !== 'any') {
          this.log(`  Note: Expected ${endpoint.expectedStatus}, got ${result.statusCode}`, 'warning');
        }
      } else {
        this.log(`${endpoint.name}: FAILED - ${result.error}`, 'error');
      }
    }

    this.generateReport();
    return true;
  }

  generateReport() {
    this.log('\n📊 API PERFORMANCE REPORT', 'info');
    this.log('='.repeat(50), 'info');

    const successfulTests = this.results.filter(r => r.success);
    const failedTests = this.results.filter(r => !r.success);
    
    if (successfulTests.length > 0) {
      const responseTimes = successfulTests.map(r => r.responseTime);
      const avgResponseTime = Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length);
      const minResponseTime = Math.min(...responseTimes);
      const maxResponseTime = Math.max(...responseTimes);
      
      // Performance distribution
      const fast = successfulTests.filter(r => r.responseTime <= PERFORMANCE_THRESHOLDS.fast).length;
      const acceptable = successfulTests.filter(r => 
        r.responseTime > PERFORMANCE_THRESHOLDS.fast && 
        r.responseTime <= PERFORMANCE_THRESHOLDS.acceptable
      ).length;
      const slow = successfulTests.filter(r => 
        r.responseTime > PERFORMANCE_THRESHOLDS.acceptable && 
        r.responseTime <= PERFORMANCE_THRESHOLDS.slow
      ).length;
      const critical = successfulTests.filter(r => r.responseTime > PERFORMANCE_THRESHOLDS.slow).length;

      this.log('\n⚡ RESPONSE TIME STATISTICS:', 'info');
      this.log(`  Average: ${avgResponseTime}ms`, avgResponseTime <= PERFORMANCE_THRESHOLDS.acceptable ? 'success' : 'warning');
      this.log(`  Min: ${minResponseTime}ms`, 'info');
      this.log(`  Max: ${maxResponseTime}ms`, 'info');
      
      this.log('\n📈 PERFORMANCE DISTRIBUTION:', 'info');
      this.log(`  Fast (≤${PERFORMANCE_THRESHOLDS.fast}ms): ${fast}`, 'success');
      this.log(`  Acceptable (≤${PERFORMANCE_THRESHOLDS.acceptable}ms): ${acceptable}`, 'timing');
      this.log(`  Slow (≤${PERFORMANCE_THRESHOLDS.slow}ms): ${slow}`, 'warning');
      this.log(`  Critical (>${PERFORMANCE_THRESHOLDS.slow}ms): ${critical}`, critical > 0 ? 'error' : 'info');
    }

    // Failed tests
    if (failedTests.length > 0) {
      this.log(`\n❌ FAILED TESTS (${failedTests.length}):`, 'error');
      failedTests.forEach(test => {
        this.log(`  ${test.endpoint.name}: ${test.error}`, 'error');
      });
    }

    // Overall assessment
    const successRate = Math.round((successfulTests.length / this.results.length) * 100);
    const avgResponseTime = successfulTests.length > 0 
      ? Math.round(successfulTests.reduce((sum, r) => sum + r.responseTime, 0) / successfulTests.length)
      : 0;
    
    this.log('\n🎯 OVERALL ASSESSMENT:', 'info');
    this.log(`  Success Rate: ${successRate}%`, successRate >= 90 ? 'success' : successRate >= 70 ? 'warning' : 'error');
    this.log(`  Failed Tests: ${failedTests.length}`, failedTests.length === 0 ? 'success' : 'warning');
    
    if (successfulTests.length > 0) {
      if (avgResponseTime <= PERFORMANCE_THRESHOLDS.fast) {
        this.log('\n🚀 EXCELLENT: API performance is very fast!', 'success');
      } else if (avgResponseTime <= PERFORMANCE_THRESHOLDS.acceptable) {
        this.log('\n✅ GOOD: API performance is acceptable', 'success');
      } else if (avgResponseTime <= PERFORMANCE_THRESHOLDS.slow) {
        this.log('\n⚠️ SLOW: API performance needs optimization', 'warning');
      } else {
        this.log('\n❌ CRITICAL: API performance is too slow', 'error');
      }
    }

    // Migration status
    if (successRate >= 90 && avgResponseTime <= PERFORMANCE_THRESHOLDS.acceptable) {
      this.log('\n✅ MIGRATION SUCCESS: PostgreSQL direct connection is performing well!', 'success');
    } else if (successRate >= 70) {
      this.log('\n⚠️ MIGRATION PARTIAL: Some performance issues detected', 'warning');
    } else {
      this.log('\n❌ MIGRATION ISSUES: Significant problems detected', 'error');
    }
  }
}

// Helper function to check if server is running
function checkServerRunning() {
  return new Promise((resolve) => {
    const req = http.request(`http://localhost:${TEST_CONFIG.port}/`, {
      method: 'GET',
      timeout: 2000
    }, (res) => {
      resolve(true);
    });

    req.on('error', () => {
      resolve(false);
    });

    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });

    req.end();
  });
}

// Main execution
async function main() {
  // Check if development server is running
  const serverRunning = await checkServerRunning();
  
  if (!serverRunning) {
    console.log('❌ Development server is not running on port', TEST_CONFIG.port);
    console.log('');
    console.log('🚀 Please start the development server first:');
    console.log('   npm run dev');
    console.log('');
    console.log('Then run this test again:');
    console.log('   npm run test:api-performance');
    process.exit(1);
  }

  const tester = new APIPerformanceTester();
  const success = await tester.testAllEndpoints();
  
  process.exit(success ? 0 : 1);
}

if (require.main === module) {
  main().catch((error) => {
    console.error('❌ Test execution failed:', error);
    process.exit(1);
  });
}

module.exports = APIPerformanceTester;