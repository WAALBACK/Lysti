console.log('Starting module load...');

class TestClass {
    constructor() {
        console.log('TestClass constructor called');
    }
}

console.log('About to export...');
module.exports = { TestClass };
console.log('Export completed');