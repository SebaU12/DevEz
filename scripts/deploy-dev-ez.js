require('dotenv').config();
const { ethers } = require('hardhat');

async function main() {
    console.log('Deploying DevEzAgreements to Arbitrum Sepolia...');

    const [backendSigner] = await ethers.getSigners();
    console.log(`Backend signer: ${backendSigner.address}`);

    const ContractFactory = await ethers.getContractFactory('DevEzAgreements');
    const contract = await ContractFactory.deploy();
    await contract.waitForDeployment();

    const address = await contract.getAddress();
    const receipt = await contract.deploymentTransaction().wait();

    console.log('Deployment complete');
    console.log(`Contract address: ${address}`);
    console.log(`Transaction hash: ${receipt.hash}`);
    console.log(`Block number: ${receipt.blockNumber}`);
    console.log(`DEV_EZ_CONTRACT_ADDRESS=${address}`);
}

if (require.main === module) {
    main().catch((error) => {
        console.error(error);
        process.exit(1);
    });
}

module.exports = main;
