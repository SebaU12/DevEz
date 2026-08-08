const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

const { HttpError } = require('../common/errors');
const { AgreementStatus, BlockchainStatus, createId, now } = require('../common/domain');
const { appendAuditEvent } = require('../common/audit');

class BlockchainService {
    constructor(database) {
        this.database = database;
        this.contractAddress = process.env.DEV_EZ_CONTRACT_ADDRESS || process.env.CONTRACT_ADDRESS || null;
        this.chainId = Number(process.env.ARBITRUM_CHAIN_ID || 421614);
    }

    getMode() {
        if (process.env.USE_BLOCKCHAIN_MOCK === 'true') {
            return 'mock';
        }

        if (process.env.ARBITRUM_RPC_URL && process.env.BACKEND_PRIVATE_KEY && this.contractAddress) {
            return 'live';
        }

        return 'disabled';
    }

    getAgreementBlockchainState(agreementId) {
        const data = this.database.read();
        const agreement = data.agreements.find((item) => item.id === agreementId);

        if (!agreement) {
            throw new HttpError(404, 'Agreement not found');
        }

        return data.blockchainRecords.find((item) => item.agreementId === agreementId) || {
            agreementId,
            status: agreement.blockchainStatus
        };
    }

    async registerAgreement(agreementId) {
        const snapshot = this.database.read();
        const agreement = snapshot.agreements.find((item) => item.id === agreementId);

        if (!agreement) {
            throw new HttpError(404, 'Agreement not found');
        }

        const existingRecord = snapshot.blockchainRecords.find((item) => item.agreementId === agreementId);
        if (existingRecord && existingRecord.status === BlockchainStatus.CONFIRMED) {
            if (agreement.status === AgreementStatus.SIGNED) {
                this.database.update((data) => {
                    const currentAgreement = data.agreements.find((item) => item.id === agreementId);
                    currentAgreement.status = AgreementStatus.ACTIVE;
                    currentAgreement.updatedAt = now();
                });
            }

            return existingRecord;
        }

        if (agreement.status !== AgreementStatus.SIGNED) {
            throw new HttpError(400, 'Agreement must be SIGNED before blockchain registration');
        }

        const latestContract = snapshot.contracts
            .filter((contract) => contract.agreementId === agreementId)
            .sort((left, right) => right.version - left.version)[0] || null;

        if (!latestContract) {
            throw new HttpError(400, 'Agreement does not have a contract to register');
        }

        const client = snapshot.users.find((item) => item.id === agreement.clientId);
        const freelancer = snapshot.users.find((item) => item.id === agreement.freelancerId);
        const milestones = snapshot.milestones
            .filter((item) => item.agreementId === agreementId)
            .sort((left, right) => left.position - right.position);

        if (!client || !freelancer) {
            throw new HttpError(404, 'Agreement participants not found');
        }

        if (!client.walletAddress || !freelancer.walletAddress) {
            throw new HttpError(400, 'Both participants need wallet addresses before blockchain registration');
        }

        const hash = this.hashContract(latestContract.content);
        let blockchainResult;

        try {
            if (this.getMode() === 'mock') {
                blockchainResult = this.mockRegisterAgreement(agreementId, hash, milestones.length);
            } else if (this.getMode() === 'live') {
                blockchainResult = await this.liveRegisterAgreement({
                    clientWallet: client.walletAddress,
                    freelancerWallet: freelancer.walletAddress,
                    hash,
                    milestoneTitles: milestones.map((milestone) => milestone.title)
                });
            } else {
                throw new HttpError(503, 'Blockchain service is disabled. Enable USE_BLOCKCHAIN_MOCK or configure Arbitrum credentials.');
            }
        } catch (error) {
            this.database.update((data) => {
                const currentAgreement = data.agreements.find((item) => item.id === agreementId);
                if (currentAgreement) {
                    currentAgreement.blockchainStatus = BlockchainStatus.FAILED;
                    currentAgreement.updatedAt = now();
                }
            });
            throw error;
        }

        return this.database.update((data) => {
            const currentAgreement = data.agreements.find((item) => item.id === agreementId);
            const currentContract = data.contracts.find((contract) => contract.id === latestContract.id);
            const currentMilestones = data.milestones
                .filter((item) => item.agreementId === agreementId)
                .sort((left, right) => left.position - right.position);
            const currentExistingRecord = data.blockchainRecords.find((item) => item.agreementId === agreementId);

            currentContract.hash = hash;

            const record = currentExistingRecord || {
                id: createId(),
                agreementId,
                createdAt: now()
            };

            record.chainId = this.chainId;
            record.contractAddress = blockchainResult.contractAddress;
            record.blockchainAgreementId = blockchainResult.blockchainAgreementId;
            record.transactionHash = blockchainResult.transactionHash;
            record.blockNumber = blockchainResult.blockNumber;
            record.status = BlockchainStatus.CONFIRMED;
            record.updatedAt = now();

            if (!currentExistingRecord) {
                data.blockchainRecords.push(record);
            }

            currentAgreement.blockchainStatus = BlockchainStatus.CONFIRMED;
            currentAgreement.status = AgreementStatus.ACTIVE;
            currentAgreement.updatedAt = now();

            currentMilestones.forEach((milestone, index) => {
                milestone.blockchainMilestoneId = index;
                milestone.updatedAt = now();
            });

            appendAuditEvent(data, agreementId, 'BLOCKCHAIN_REGISTERED', {
                transactionHash: record.transactionHash,
                blockchainAgreementId: record.blockchainAgreementId
            });

            return record;
        });
    }

    async approveMilestone(milestoneId) {
        const snapshot = this.database.read();
        const milestone = snapshot.milestones.find((item) => item.id === milestoneId);

        if (!milestone) {
            throw new HttpError(404, 'Milestone not found');
        }

        const blockchainRecord = snapshot.blockchainRecords.find((item) => item.agreementId === milestone.agreementId);

        if (!blockchainRecord || blockchainRecord.status !== BlockchainStatus.CONFIRMED) {
            throw new HttpError(400, 'Agreement is not registered on blockchain');
        }

        if (this.getMode() === 'mock') {
            return this.mockApproveMilestone(milestoneId, blockchainRecord.blockchainAgreementId, milestone.blockchainMilestoneId || 0);
        }

        if (this.getMode() === 'live') {
            return this.liveApproveMilestone(blockchainRecord.blockchainAgreementId, milestone.blockchainMilestoneId || 0);
        }

        throw new HttpError(503, 'Blockchain service is disabled. Enable USE_BLOCKCHAIN_MOCK or configure Arbitrum credentials.');
    }

    hashContract(content) {
        return `0x${crypto.createHash('sha256').update(content).digest('hex')}`;
    }

    mockRegisterAgreement(agreementId, hash, milestoneCount) {
        const digest = crypto.createHash('sha256').update(`register:${agreementId}:${hash}`).digest('hex');

        return {
            chainId: this.chainId,
            contractAddress: this.contractAddress || '0x000000000000000000000000000000000000dEaD',
            blockchainAgreementId: parseInt(digest.slice(0, 8), 16),
            transactionHash: `0x${digest}`,
            blockNumber: parseInt(digest.slice(8, 16), 16),
            milestoneCount
        };
    }

    mockApproveMilestone(milestoneId, blockchainAgreementId, blockchainMilestoneId) {
        const digest = crypto.createHash('sha256').update(`approve:${milestoneId}:${blockchainAgreementId}:${blockchainMilestoneId}`).digest('hex');

        return {
            chainId: this.chainId,
            blockchainAgreementId,
            blockchainMilestoneId,
            transactionHash: `0x${digest}`,
            blockNumber: parseInt(digest.slice(0, 8), 16)
        };
    }

    getLiveContract() {
        const artifactPath = path.join(process.cwd(), 'artifacts', 'contracts', 'DevEzAgreements.sol', 'DevEzAgreements.json');

        if (!fs.existsSync(artifactPath)) {
            throw new HttpError(503, 'DevEzAgreements artifact not found. Run npx hardhat compile first.');
        }

        const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
        const provider = new ethers.JsonRpcProvider(process.env.ARBITRUM_RPC_URL);
        const signer = new ethers.Wallet(process.env.BACKEND_PRIVATE_KEY, provider);

        return new ethers.Contract(this.contractAddress, artifact.abi, signer);
    }

    async liveRegisterAgreement({ clientWallet, freelancerWallet, hash, milestoneTitles }) {
        const contract = this.getLiveContract();
        const nextAgreementId = await contract.nextAgreementId();
        const tx = await contract.createAgreement(clientWallet, freelancerWallet, hash, milestoneTitles);
        const receipt = await tx.wait();

        return {
            chainId: this.chainId,
            contractAddress: this.contractAddress,
            blockchainAgreementId: Number(nextAgreementId),
            transactionHash: tx.hash,
            blockNumber: receipt.blockNumber,
            milestoneCount: milestoneTitles.length
        };
    }

    async liveApproveMilestone(blockchainAgreementId, blockchainMilestoneId) {
        const contract = this.getLiveContract();
        const tx = await contract.approveMilestone(blockchainAgreementId, blockchainMilestoneId);
        const receipt = await tx.wait();

        return {
            chainId: this.chainId,
            blockchainAgreementId,
            blockchainMilestoneId,
            transactionHash: tx.hash,
            blockNumber: receipt.blockNumber
        };
    }
}

module.exports = BlockchainService;
