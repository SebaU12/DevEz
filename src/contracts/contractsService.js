const { HttpError } = require('../common/errors');

class ContractsService {
    constructor(database) {
        this.database = database;
    }

    getContractsByAgreement(agreementId) {
        const data = this.database.read();
        const agreement = data.agreements.find((item) => item.id === agreementId);

        if (!agreement) {
            throw new HttpError(404, 'Agreement not found');
        }

        return data.contracts
            .filter((contract) => contract.agreementId === agreementId)
            .sort((left, right) => right.version - left.version);
    }
}

module.exports = ContractsService;
