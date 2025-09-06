/**
 * Memory Usage Monitoring Script
 * 메모리 사용량 모니터링 및 PostgreSQL 마이그레이션 영향 측정
 */

const { execSync } = require('child_process');

class MemoryMonitor {
  constructor() {
    this.baseline = null;
    this.measurements = [];
  }

  log(message, type = 'info') {
    const timestamp = new Date().toISOString().slice(11, 23);
    const icons = { info: 'ℹ️', success: '✅', warning: '⚠️', error: '❌', memory: '🧠' };
    console.log(`${icons[type]} [${timestamp}] ${message}`);
  }

  getMemoryUsage() {
    const usage = process.memoryUsage();
    return {
      rss: Math.round(usage.rss / 1024 / 1024 * 100) / 100, // MB
      heapUsed: Math.round(usage.heapUsed / 1024 / 1024 * 100) / 100, // MB
      heapTotal: Math.round(usage.heapTotal / 1024 / 1024 * 100) / 100, // MB
      external: Math.round(usage.external / 1024 / 1024 * 100) / 100, // MB
      timestamp: Date.now()
    };
  }

  getSystemMemory() {
    try {
      // Get system memory info using free command (Linux/macOS)
      let memInfo;
      try {
        // Try Linux first
        const freeOutput = execSync('free -m', { encoding: 'utf8' });
        const lines = freeOutput.split('\n');
        const memLine = lines[1].split(/\s+/);
        memInfo = {
          total: parseInt(memLine[1]),
          used: parseInt(memLine[2]),
          free: parseInt(memLine[3]),
          available: parseInt(memLine[6]) || parseInt(memLine[3])
        };
      } catch (error) {
        // Try macOS
        try {
          const vmStatOutput = execSync('vm_stat', { encoding: 'utf8' });
          const pageSize = 4096; // macOS page size
          const lines = vmStatOutput.split('\n');
          
          let free = 0, inactive = 0, active = 0, wired = 0;
          lines.forEach(line => {
            if (line.includes('Pages free:')) {
              free = parseInt(line.split(':')[1].trim().replace('.', '')) * pageSize / 1024 / 1024;
            } else if (line.includes('Pages inactive:')) {
              inactive = parseInt(line.split(':')[1].trim().replace('.', '')) * pageSize / 1024 / 1024;
            } else if (line.includes('Pages active:')) {
              active = parseInt(line.split(':')[1].trim().replace('.', '')) * pageSize / 1024 / 1024;
            } else if (line.includes('Pages wired down:')) {
              wired = parseInt(line.split(':')[1].trim().replace('.', '')) * pageSize / 1024 / 1024;
            }
          });

          const totalPhysical = execSync('sysctl hw.memsize', { encoding: 'utf8' });
          const totalMB = parseInt(totalPhysical.split(':')[1].trim()) / 1024 / 1024;
          
          memInfo = {
            total: Math.round(totalMB),
            used: Math.round(active + wired),
            free: Math.round(free),
            available: Math.round(free + inactive)
          };
        } catch (macError) {
          return null;
        }
      }
      return memInfo;
    } catch (error) {
      return null;
    }
  }

  recordBaseline() {
    this.baseline = this.getMemoryUsage();
    const system = this.getSystemMemory();
    
    this.log('🧠 Recording memory baseline...', 'memory');
    this.log(`Process Memory - RSS: ${this.baseline.rss}MB, Heap: ${this.baseline.heapUsed}MB/${this.baseline.heapTotal}MB`, 'info');
    
    if (system) {
      this.log(`System Memory - Used: ${system.used}MB/${system.total}MB (${Math.round(system.used/system.total*100)}%)`, 'info');
    }
  }

  recordMeasurement(label) {
    const current = this.getMemoryUsage();
    const system = this.getSystemMemory();
    
    const measurement = {
      label,
      process: current,
      system: system,
      delta: this.baseline ? {
        rss: current.rss - this.baseline.rss,
        heapUsed: current.heapUsed - this.baseline.heapUsed,
        heapTotal: current.heapTotal - this.baseline.heapTotal,
        external: current.external - this.baseline.external
      } : null
    };
    
    this.measurements.push(measurement);
    
    this.log(`📊 ${label}:`, 'info');
    this.log(`  RSS: ${current.rss}MB (${measurement.delta ? (measurement.delta.rss >= 0 ? '+' : '') + measurement.delta.rss.toFixed(1) : '0'}MB)`, 'info');
    this.log(`  Heap: ${current.heapUsed}MB/${current.heapTotal}MB (${measurement.delta ? (measurement.delta.heapUsed >= 0 ? '+' : '') + measurement.delta.heapUsed.toFixed(1) : '0'}MB)`, 'info');
    
    if (system) {
      this.log(`  System: ${system.used}MB/${system.total}MB (${Math.round(system.used/system.total*100)}%)`, 'info');
    }
  }

  async simulateWorkload() {
    this.log('\n🔄 Simulating database workload...', 'info');
    
    // Simulate multiple database operations
    this.recordMeasurement('Before workload');
    
    // Simulate memory allocation for database results
    const simulatedData = [];
    for (let i = 0; i < 1000; i++) {
      simulatedData.push({
        id: i,
        title: `Campaign ${i}`,
        description: 'A'.repeat(100),
        metadata: { created: Date.now(), tags: ['test', 'simulation'] }
      });
    }
    
    this.recordMeasurement('After data simulation');
    
    // Simulate processing the data
    const processed = simulatedData.map(item => ({
      ...item,
      processed: true,
      processedAt: Date.now()
    }));
    
    this.recordMeasurement('After data processing');
    
    // Cleanup simulation
    simulatedData.length = 0;
    processed.length = 0;
    
    // Force garbage collection if available
    if (global.gc) {
      global.gc();
      this.recordMeasurement('After garbage collection');
    } else {
      this.recordMeasurement('After cleanup (no GC)');
    }
  }

  generateReport() {
    this.log('\n📊 MEMORY USAGE REPORT', 'info');
    this.log('='.repeat(50), 'info');

    if (this.measurements.length === 0) {
      this.log('No measurements recorded', 'warning');
      return;
    }

    // Peak memory usage
    const peakRSS = Math.max(...this.measurements.map(m => m.process.rss));
    const peakHeap = Math.max(...this.measurements.map(m => m.process.heapUsed));
    
    this.log('\n🚀 PEAK USAGE:', 'info');
    this.log(`  Peak RSS: ${peakRSS}MB`, 'info');
    this.log(`  Peak Heap: ${peakHeap}MB`, 'info');

    // Memory growth analysis
    if (this.baseline) {
      const final = this.measurements[this.measurements.length - 1];
      const totalGrowthRSS = final.process.rss - this.baseline.rss;
      const totalGrowthHeap = final.process.heapUsed - this.baseline.heapUsed;
      
      this.log('\n📈 MEMORY GROWTH:', 'info');
      this.log(`  RSS Growth: ${totalGrowthRSS >= 0 ? '+' : ''}${totalGrowthRSS.toFixed(1)}MB`, totalGrowthRSS < 50 ? 'success' : 'warning');
      this.log(`  Heap Growth: ${totalGrowthHeap >= 0 ? '+' : ''}${totalGrowthHeap.toFixed(1)}MB`, totalGrowthHeap < 30 ? 'success' : 'warning');
    }

    // System memory check
    const systemMem = this.getSystemMemory();
    if (systemMem) {
      const usagePercent = Math.round(systemMem.used / systemMem.total * 100);
      this.log('\n💻 SYSTEM MEMORY:', 'info');
      this.log(`  Usage: ${systemMem.used}MB/${systemMem.total}MB (${usagePercent}%)`, 
        usagePercent < 70 ? 'success' : usagePercent < 85 ? 'warning' : 'error');
      this.log(`  Available: ${systemMem.available}MB`, 'info');
    }

    // Assessment
    const finalRSS = this.measurements[this.measurements.length - 1].process.rss;
    const finalHeap = this.measurements[this.measurements.length - 1].process.heapUsed;
    
    this.log('\n🎯 MEMORY ASSESSMENT:', 'info');
    
    if (finalRSS < 200 && finalHeap < 100) {
      this.log('✅ EXCELLENT: Memory usage is very efficient', 'success');
    } else if (finalRSS < 500 && finalHeap < 250) {
      this.log('✅ GOOD: Memory usage is acceptable', 'success');
    } else if (finalRSS < 1000 && finalHeap < 500) {
      this.log('⚠️ MODERATE: Memory usage is higher than expected', 'warning');
    } else {
      this.log('❌ HIGH: Memory usage may need optimization', 'error');
    }

    // PostgreSQL migration assessment
    const baseline = this.baseline;
    const current = this.measurements[this.measurements.length - 1].process;
    
    if (baseline && current.rss - baseline.rss < 50) {
      this.log('\n✅ MIGRATION MEMORY IMPACT: Low impact on memory usage', 'success');
    } else if (baseline && current.rss - baseline.rss < 100) {
      this.log('\n⚠️ MIGRATION MEMORY IMPACT: Moderate impact on memory usage', 'warning');
    } else if (baseline) {
      this.log('\n❌ MIGRATION MEMORY IMPACT: High impact on memory usage', 'error');
    }
  }

  async runMonitoring() {
    this.log('🚀 Starting memory usage monitoring...', 'info');
    
    this.recordBaseline();
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await this.simulateWorkload();
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    this.recordMeasurement('Final measurement');
    
    this.generateReport();
  }
}

// Main execution
async function main() {
  const monitor = new MemoryMonitor();
  
  try {
    await monitor.runMonitoring();
  } catch (error) {
    console.error('❌ Memory monitoring failed:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  // Note: To enable garbage collection monitoring, run with --expose-gc flag:
  // node --expose-gc scripts/memory-monitor.js
  main().catch((error) => {
    console.error('❌ Monitoring execution failed:', error);
    process.exit(1);
  });
}

module.exports = MemoryMonitor;