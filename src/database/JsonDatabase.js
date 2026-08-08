const fs = require('fs');
const path = require('path');

const { createEmptyStore } = require('../common/domain');

class JsonDatabase {
    constructor(filePath = process.env.DATA_FILE_PATH || path.join(process.cwd(), 'data', 'dev-ez-mvp.json')) {
        this.filePath = filePath;
        this.ensureStore();
    }

    ensureStore() {
        const directory = path.dirname(this.filePath);
        fs.mkdirSync(directory, { recursive: true });

        if (!fs.existsSync(this.filePath)) {
            fs.writeFileSync(this.filePath, JSON.stringify(createEmptyStore(), null, 2));
        }
    }

    read() {
        this.ensureStore();
        return JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
    }

    write(data) {
        this.ensureStore();
        fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2));
    }

    update(mutator) {
        const data = this.read();
        const result = mutator(data);
        this.write(data);
        return result;
    }

    getFilePath() {
        return this.filePath;
    }

    getStats() {
        const data = this.read();
        const counts = {};

        for (const [key, value] of Object.entries(data)) {
            counts[key] = Array.isArray(value) ? value.length : 0;
        }

        return {
            filePath: this.filePath,
            counts
        };
    }
}

module.exports = JsonDatabase;
