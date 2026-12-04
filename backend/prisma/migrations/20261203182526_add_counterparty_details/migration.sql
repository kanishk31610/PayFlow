-- AlterTable
ALTER TABLE `wallettransaction` ADD COLUMN `counterpartyEmail` VARCHAR(191) NULL,
    ADD COLUMN `counterpartyName` VARCHAR(191) NULL;
