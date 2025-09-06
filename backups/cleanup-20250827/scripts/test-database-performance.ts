/**
 * Database Performance Test Script
 * PostgreSQL 직접 연결 모듈 성능 테스트 및 검증
 */

import { performance } from 'perf_hooks';
import { database } from '../src/lib/db/index-new';

// Test configuration
const TEST_CONFIG = {
  connectionTests: 10,
  readTests: 20,
  writeTests: 5,
  concurrentTests: 5,
  timeout: 10000 // 10 seconds
};

// Performance thresholds (in milliseconds)
const PERFORMANCE_THRESHOLDS = {
  connection: 1000,    // Connection should be under 1s
  simpleRead: 200,     // Simple reads under 200ms
  complexRead: 500,    // Complex reads under 500ms
  write: 300,          // Writes under 300ms
  concurrent: 1000     // Concurrent operations under 1s
};

class DatabaseTester {
  constructor() {
    this.results = {
      connectionTests: [],
      readTests: [],
      writeTests: [],
      concurrentTests: [],
      errors: []
    };
  }

  log(message, type = 'info') {
    const timestamp = new Date().toISOString().slice(11, 23);
    const icons = { info: 'ℹ️', success: '✅', warning: '⚠️', error: '❌' };
    console.log(`${icons[type]} [${timestamp}] ${message}`);
  }

  async measureTime(operation, description) {
    const start = performance.now();
    try {
      const result = await Promise.race([
        operation(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Operation timeout')), TEST_CONFIG.timeout)
        )
      ]);
      const end = performance.now();
      const duration = Math.round(end - start);
      return { success: true, duration, result, description };
    } catch (error) {
      const end = performance.now();
      const duration = Math.round(end - start);
      this.results.errors.push({ description, error: error.message, duration });
      return { success: false, duration, error: error.message, description };
    }
  }

  // Test 1: Database Connection Health
  async testConnection() {
    this.log('🔍 Testing database connection health...', 'info');
    
    for (let i = 1; i <= TEST_CONFIG.connectionTests; i++) {
      const result = await this.measureTime(
        () => database.health.checkConnection(),
        `Connection test #${i}`
      );
      
      this.results.connectionTests.push(result);
      
      if (result.success) {
        this.log(`Connection test #${i}: ${result.duration}ms`, 'success');
      } else {
        this.log(`Connection test #${i} failed: ${result.error}`, 'error');
      }
    }
  }

  // Test 2: Simple Read Operations
  async testSimpleReads() {
    this.log('📖 Testing simple read operations...', 'info');
    
    const readOperations = [
      () => database.campaign.count(),
      () => database.user.count(),
      () => database.category.findMany({ limit: 10 }),
      () => database.campaign.findMany({ limit: 5, select: ['id', 'title'] })
    ];

    for (let i = 0; i < TEST_CONFIG.readTests; i++) {
      const operation = readOperations[i % readOperations.length];
      const opName = operation.toString().match(/database\.(\w+)\.(\w+)/);
      const description = opName ? `${opName[1]}.${opName[2]}` : `Read test #${i + 1}`;
      
      const result = await this.measureTime(operation, description);
      this.results.readTests.push(result);
      
      if (result.success) {
        this.log(`${description}: ${result.duration}ms`, 'success');
      } else {
        this.log(`${description} failed: ${result.error}`, 'error');
      }
    }
  }

  // Test 3: Write Operations
  async testWrites() {
    this.log('✏️ Testing write operations...', 'info');
    
    // Create a test user first
    const testUserId = `test_user_${Date.now()}`;
    
    const writeOperations = [
      // Test user creation
      () => database.user.create({
        data: {
          id: testUserId,
          email: `${testUserId}@test.com`,
          name: `Test User ${Date.now()}`,
          type: 'INFLUENCER',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      }),
      
      // Test user update
      () => database.user.update({
        where: { id: testUserId },
        data: { 
          name: `Updated User ${Date.now()}`,
          updatedAt: new Date()
        }
      }),
      
      // Test user deletion
      () => database.user.delete({
        where: { id: testUserId }
      })
    ];

    for (let i = 0; i < writeOperations.length; i++) {
      const operation = writeOperations[i];
      const descriptions = ['User Create', 'User Update', 'User Delete'];
      const description = descriptions[i];
      
      const result = await this.measureTime(operation, description);
      this.results.writeTests.push(result);
      
      if (result.success) {
        this.log(`${description}: ${result.duration}ms`, 'success');
      } else {
        this.log(`${description} failed: ${result.error}`, 'error');
      }
    }
  }

  // Test 4: Concurrent Operations
  async testConcurrentOps() {
    this.log('🔄 Testing concurrent operations...', 'info');
    
    const concurrentOperations = Array(TEST_CONFIG.concurrentTests).fill().map((_, i) => 
      () => database.campaign.count()
    );

    const start = performance.now();
    try {
      const results = await Promise.all(
        concurrentOperations.map(op => this.measureTime(op, 'Concurrent count'))
      );
      const end = performance.now();
      const totalDuration = Math.round(end - start);
      
      this.results.concurrentTests = results;
      this.log(`${TEST_CONFIG.concurrentTests} concurrent operations: ${totalDuration}ms total`, 'success');
      
      return { success: true, duration: totalDuration };
    } catch (error) {
      const end = performance.now();
      const totalDuration = Math.round(end - start);
      this.log(`Concurrent operations failed: ${error.message}`, 'error');
      
      return { success: false, duration: totalDuration, error: error.message };
    }
  }

  // Test 5: Memory Usage Monitoring
  async testMemoryUsage() {
    this.log('🧠 Monitoring memory usage...', 'info');
    
    const initialMemory = process.memoryUsage();
    
    // Perform multiple operations to stress test memory
    for (let i = 0; i < 50; i++) {
      await database.campaign.findMany({ limit: 10 });
    }
    
    const finalMemory = process.memoryUsage();
    
    const memoryDiff = {
      rss: finalMemory.rss - initialMemory.rss,
      heapUsed: finalMemory.heapUsed - initialMemory.heapUsed,
      heapTotal: finalMemory.heapTotal - initialMemory.heapTotal,
      external: finalMemory.external - initialMemory.external
    };
    
    this.log(`Memory usage change:`, 'info');
    this.log(`  RSS: ${Math.round(memoryDiff.rss / 1024 / 1024 * 100) / 100} MB`, 'info');
    this.log(`  Heap Used: ${Math.round(memoryDiff.heapUsed / 1024 / 1024 * 100) / 100} MB`, 'info');
    this.log(`  Heap Total: ${Math.round(memoryDiff.heapTotal / 1024 / 1024 * 100) / 100} MB`, 'info');
    
    return memoryDiff;
  }

  // Generate performance report
  generateReport() {
    this.log('\n📊 PERFORMANCE REPORT', 'info');
    this.log('='.repeat(50), 'info');
    
    // Connection tests analysis
    const connectionTimes = this.results.connectionTests
      .filter(r => r.success)
      .map(r => r.duration);
    
    if (connectionTimes.length > 0) {
      const avgConnection = Math.round(connectionTimes.reduce((a, b) => a + b, 0) / connectionTimes.length);
      const maxConnection = Math.max(...connectionTimes);
      const minConnection = Math.min(...connectionTimes);
      
      this.log(`\n🔗 CONNECTION PERFORMANCE:`, 'info');
      this.log(`  Average: ${avgConnection}ms`, avgConnection < PERFORMANCE_THRESHOLDS.connection ? 'success' : 'warning');
      this.log(`  Min: ${minConnection}ms`, 'info');
      this.log(`  Max: ${maxConnection}ms`, 'info');
      this.log(`  Success Rate: ${connectionTimes.length}/${TEST_CONFIG.connectionTests}`, 'info');
    }
    
    // Read tests analysis
    const readTimes = this.results.readTests
      .filter(r => r.success)
      .map(r => r.duration);
    
    if (readTimes.length > 0) {
      const avgRead = Math.round(readTimes.reduce((a, b) => a + b, 0) / readTimes.length);
      const maxRead = Math.max(...readTimes);
      const minRead = Math.min(...readTimes);
      
      this.log(`\n📖 READ PERFORMANCE:`, 'info');
      this.log(`  Average: ${avgRead}ms`, avgRead < PERFORMANCE_THRESHOLDS.simpleRead ? 'success' : 'warning');
      this.log(`  Min: ${minRead}ms`, 'info');
      this.log(`  Max: ${maxRead}ms`, 'info');
      this.log(`  Success Rate: ${readTimes.length}/${TEST_CONFIG.readTests}`, 'info');
    }
    
    // Write tests analysis
    const writeTimes = this.results.writeTests
      .filter(r => r.success)
      .map(r => r.duration);
    
    if (writeTimes.length > 0) {
      const avgWrite = Math.round(writeTimes.reduce((a, b) => a + b, 0) / writeTimes.length);
      const maxWrite = Math.max(...writeTimes);
      const minWrite = Math.min(...writeTimes);
      
      this.log(`\n✏️ WRITE PERFORMANCE:`, 'info');
      this.log(`  Average: ${avgWrite}ms`, avgWrite < PERFORMANCE_THRESHOLDS.write ? 'success' : 'warning');
      this.log(`  Min: ${minWrite}ms`, 'info');
      this.log(`  Max: ${maxWrite}ms`, 'info');
      this.log(`  Success Rate: ${writeTimes.length}/3`, 'info');
    }
    
    // Error summary
    if (this.results.errors.length > 0) {
      this.log(`\n❌ ERRORS (${this.results.errors.length}):`, 'error');
      this.results.errors.forEach(error => {
        this.log(`  ${error.description}: ${error.error}`, 'error');
      });
    }
    
    // Overall assessment
    const totalErrors = this.results.errors.length;
    const totalTests = TEST_CONFIG.connectionTests + TEST_CONFIG.readTests + 3; // 3 write tests
    const successRate = Math.round(((totalTests - totalErrors) / totalTests) * 100);
    
    this.log(`\n🎯 OVERALL ASSESSMENT:`, 'info');
    this.log(`  Success Rate: ${successRate}%`, successRate >= 95 ? 'success' : successRate >= 80 ? 'warning' : 'error');
    this.log(`  Total Errors: ${totalErrors}`, totalErrors === 0 ? 'success' : 'warning');
    
    if (successRate >= 95 && totalErrors === 0) {
      this.log('\n✅ MIGRATION SUCCESS: Database performance is excellent!', 'success');
    } else if (successRate >= 80) {
      this.log('\n⚠️ MIGRATION ACCEPTABLE: Some performance issues detected', 'warning');
    } else {
      this.log('\n❌ MIGRATION ISSUES: Significant problems detected', 'error');
    }
  }

  async runAllTests() {
    try {
      this.log('🚀 Starting comprehensive database performance tests...', 'info');
      this.log(`Configuration: ${JSON.stringify(TEST_CONFIG)}`, 'info');
      
      await this.testConnection();
      await this.testSimpleReads();
      await this.testWrites();
      await this.testConcurrentOps();
      await this.testMemoryUsage();
      
      this.generateReport();
      
    } catch (error) {
      this.log(`Fatal error during testing: ${error.message}`, 'error');
      process.exit(1);
    } finally {
      // Cleanup: disconnect from database
      try {
        await database.$disconnect();
        this.log('Database connection closed', 'info');
      } catch (error) {
        this.log(`Error closing database: ${error.message}`, 'warning');
      }
    }
  }
}

// Run the tests
if (require.main === module) {
  const tester = new DatabaseTester();
  tester.runAllTests()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Test execution failed:', error);
      process.exit(1);
    });
}

export default DatabaseTester;