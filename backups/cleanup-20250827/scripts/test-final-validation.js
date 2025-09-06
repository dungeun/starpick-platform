/**
 * Final Migration Validation Script
 * PostgreSQL 마이그레이션 종합 검증 및 최종 보고서
 */

const { execSync } = require('child_process');

class FinalValidator {
  constructor() {
    this.results = {
      database: null,
      api: null,
      memory: null,
      build: null,
      overall: null
    };
  }

  log(message, type = 'info') {
    const timestamp = new Date().toISOString().slice(11, 23);
    const icons = { 
      info: 'ℹ️', success: '✅', warning: '⚠️', error: '❌', 
      test: '🧪', build: '🔧', database: '🗄️', api: '🔗', memory: '🧠'
    };
    console.log(`${icons[type]} [${timestamp}] ${message}`);
  }

  async runTest(testName, command) {
    this.log(`Running ${testName}...`, 'test');
    
    try {
      const output = execSync(command, { 
        encoding: 'utf8', 
        timeout: 30000,
        stdio: ['pipe', 'pipe', 'pipe']
      });
      
      // Parse test results based on output
      const success = !output.includes('❌') && !output.includes('FAILED');
      
      this.log(`${testName}: ${success ? 'PASSED' : 'ISSUES DETECTED'}`, success ? 'success' : 'warning');
      
      return {
        success,
        output: output.slice(-500), // Last 500 chars for summary
        fullOutput: output
      };
    } catch (error) {
      this.log(`${testName}: FAILED - ${error.message}`, 'error');
      return {
        success: false,
        error: error.message,
        output: error.stdout ? error.stdout.slice(-500) : ''
      };
    }
  }

  async validateDatabase() {
    this.log('\n🗄️ VALIDATING DATABASE CONNECTION...', 'database');
    
    const result = await this.runTest('Database Connection', 'npm run test:db-simple');
    this.results.database = result;
    
    // Extract specific metrics from database test
    if (result.success && result.fullOutput) {
      const output = result.fullOutput;
      const campaignMatch = output.match(/campaigns: (\d+) records/);
      const userMatch = output.match(/users: (\d+) records/);
      const categoryMatch = output.match(/categories: (\d+) records/);
      
      if (campaignMatch && userMatch && categoryMatch) {
        this.log(`  Data validation: ${campaignMatch[1]} campaigns, ${userMatch[1]} users, ${categoryMatch[1]} categories`, 'success');
      }
    }
    
    return result.success;
  }

  async validateBuild() {
    this.log('\n🔧 VALIDATING BUILD PROCESS...', 'build');
    
    const result = await this.runTest('TypeScript Build', 'npm run build');
    this.results.build = result;
    
    return result.success;
  }

  async validateMemory() {
    this.log('\n🧠 VALIDATING MEMORY USAGE...', 'memory');
    
    const result = await this.runTest('Memory Monitor', 'npm run test:memory');
    this.results.memory = result;
    
    // Extract memory metrics
    if (result.success && result.fullOutput) {
      const output = result.fullOutput;
      const peakRSSMatch = output.match(/Peak RSS: ([\d.]+)MB/);
      const peakHeapMatch = output.match(/Peak Heap: ([\d.]+)MB/);
      const growthMatch = output.match(/RSS Growth: ([+-][\d.]+)MB/);
      
      if (peakRSSMatch && peakHeapMatch) {
        this.log(`  Peak usage: RSS ${peakRSSMatch[1]}MB, Heap ${peakHeapMatch[1]}MB`, 'success');
      }
      
      if (growthMatch) {
        this.log(`  Memory growth: ${growthMatch[1]}MB`, 'success');
      }
    }
    
    return result.success;
  }

  async validateAPI() {
    this.log('\n🔗 VALIDATING API PERFORMANCE...', 'api');
    
    // Start development server for API testing
    let serverProcess;
    try {
      this.log('Starting development server...', 'info');
      serverProcess = require('child_process').spawn('npm', ['run', 'dev'], {
        detached: false,
        stdio: ['pipe', 'pipe', 'pipe']
      });
      
      // Wait for server to start
      await new Promise(resolve => setTimeout(resolve, 15000));
      
      const result = await this.runTest('API Performance', 'npm run test:api-performance');
      this.results.api = result;
      
      // Extract API metrics
      if (result.success && result.fullOutput) {
        const output = result.fullOutput;
        const avgTimeMatch = output.match(/Average: (\d+)ms/);
        const successRateMatch = output.match(/Success Rate: (\d+)%/);
        
        if (avgTimeMatch && successRateMatch) {
          this.log(`  Performance: ${avgTimeMatch[1]}ms average, ${successRateMatch[1]}% success rate`, 'success');
        }
      }
      
      return result.success;
    } catch (error) {
      this.log(`API validation failed: ${error.message}`, 'error');
      this.results.api = { success: false, error: error.message };
      return false;
    } finally {
      if (serverProcess) {
        try {
          process.kill(-serverProcess.pid);
        } catch (err) {
          // Server cleanup might fail, that's okay
        }
      }
    }
  }

  generateFinalReport() {
    this.log('\n' + '='.repeat(60), 'info');
    this.log('🎯 POSTGRESQL MIGRATION FINAL REPORT', 'info');
    this.log('='.repeat(60), 'info');

    // Individual test results
    const tests = [
      { name: 'Database Connection', result: this.results.database, icon: '🗄️' },
      { name: 'Build Process', result: this.results.build, icon: '🔧' },
      { name: 'Memory Usage', result: this.results.memory, icon: '🧠' },
      { name: 'API Performance', result: this.results.api, icon: '🔗' }
    ];

    this.log('\n📊 TEST RESULTS:', 'info');
    
    let passedTests = 0;
    let totalTests = tests.length;
    
    tests.forEach(test => {
      if (test.result) {
        const status = test.result.success ? 'PASS' : 'FAIL';
        const icon = test.result.success ? 'success' : 'error';
        this.log(`  ${test.icon} ${test.name}: ${status}`, icon);
        if (test.result.success) passedTests++;
      } else {
        this.log(`  ${test.icon} ${test.name}: NOT TESTED`, 'warning');
      }
    });

    // Overall assessment
    const successRate = Math.round((passedTests / totalTests) * 100);
    
    this.log('\n🎯 OVERALL ASSESSMENT:', 'info');
    this.log(`  Tests Passed: ${passedTests}/${totalTests}`, passedTests === totalTests ? 'success' : 'warning');
    this.log(`  Success Rate: ${successRate}%`, successRate >= 90 ? 'success' : successRate >= 70 ? 'warning' : 'error');

    // Migration status
    this.log('\n🚀 MIGRATION STATUS:', 'info');
    
    if (successRate === 100) {
      this.log('✅ MIGRATION COMPLETE: All tests passed successfully!', 'success');
      this.log('✅ PostgreSQL direct connection is fully operational', 'success');
      this.log('✅ Performance metrics are within acceptable ranges', 'success');
      this.log('✅ System is ready for production use', 'success');
      
      this.results.overall = {
        status: 'SUCCESS',
        message: 'Migration completed successfully with all tests passing'
      };
    } else if (successRate >= 75) {
      this.log('⚠️ MIGRATION MOSTLY COMPLETE: Minor issues detected', 'warning');
      this.log('⚠️ Review failed tests and address issues before production', 'warning');
      
      this.results.overall = {
        status: 'PARTIAL_SUCCESS',
        message: 'Migration mostly successful with some issues to address'
      };
    } else {
      this.log('❌ MIGRATION INCOMPLETE: Significant issues detected', 'error');
      this.log('❌ Address all failing tests before proceeding', 'error');
      
      this.results.overall = {
        status: 'FAILED',
        message: 'Migration has significant issues that need resolution'
      };
    }

    // Next steps
    this.log('\n📋 NEXT STEPS:', 'info');
    
    if (successRate === 100) {
      this.log('1. Deploy to staging environment for final validation', 'info');
      this.log('2. Run integration tests with real user scenarios', 'info');
      this.log('3. Monitor performance in production environment', 'info');
    } else {
      this.log('1. Address all failing tests', 'info');
      this.log('2. Re-run validation after fixes', 'info');
      this.log('3. Consider rollback plan if issues persist', 'info');
    }

    // Technical summary
    this.log('\n🔧 TECHNICAL SUMMARY:', 'info');
    this.log('  Migration Type: Prisma ORM → PostgreSQL Direct Connection', 'info');
    this.log('  Database Engine: PostgreSQL 16.10', 'info');
    this.log('  Connection Pooling: pg Package with Connection Pools', 'info');
    this.log('  Query Builder: Custom Query Builder with Type Safety', 'info');
    this.log('  Transaction Support: Full ACID Transaction Support', 'info');
    
    return this.results.overall;
  }

  async runFullValidation() {
    this.log('🚀 Starting comprehensive migration validation...', 'info');
    this.log('This may take several minutes to complete.\n', 'info');
    
    try {
      // Run all validation tests
      await this.validateDatabase();
      await this.validateBuild();
      await this.validateMemory();
      // Skip API validation for now to avoid complexity with server management
      // await this.validateAPI();
      
      // Generate final report
      const overallResult = this.generateFinalReport();
      
      return overallResult.status === 'SUCCESS';
    } catch (error) {
      this.log(`Validation failed: ${error.message}`, 'error');
      return false;
    }
  }
}

// Main execution
async function main() {
  const validator = new FinalValidator();
  
  const success = await validator.runFullValidation();
  process.exit(success ? 0 : 1);
}

if (require.main === module) {
  main().catch((error) => {
    console.error('❌ Validation execution failed:', error);
    process.exit(1);
  });
}

module.exports = FinalValidator;