<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Purchase orders: suppliers, orders, their vehicles and a purchase_order_id parent
 * column on documents (invoices).
 */
final class Version20261228120000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add supplier and purchase_order tables, and the document -> purchase_order link';
    }

    // MariaDB DDL statements are not transactional (implicit commit).
    public function isTransactional(): bool
    {
        return false;
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE supplier (id INT AUTO_INCREMENT NOT NULL, name VARCHAR(255) NOT NULL, is_deleted TINYINT(1) DEFAULT 0 NOT NULL, UNIQUE INDEX UNIQ_9B2A6C7E5E237E06 (name), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE purchase_order (id INT AUTO_INCREMENT NOT NULL, supplier_id INT NOT NULL, ordered_at DATE NOT NULL COMMENT \'(DC2Type:date_immutable)\', reference VARCHAR(100) DEFAULT NULL, notes LONGTEXT DEFAULT NULL, created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', updated_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', is_deleted TINYINT(1) DEFAULT 0 NOT NULL, INDEX IDX_21E210B22ADD6D8C (supplier_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE purchase_order_vehicle (purchase_order_id INT NOT NULL, vehicle_id INT NOT NULL, INDEX IDX_3BE8F4D2A45D7E6A (purchase_order_id), INDEX IDX_3BE8F4D2545317D1 (vehicle_id), PRIMARY KEY(purchase_order_id, vehicle_id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE purchase_order ADD CONSTRAINT FK_21E210B22ADD6D8C FOREIGN KEY (supplier_id) REFERENCES supplier (id)');
        $this->addSql('ALTER TABLE purchase_order_vehicle ADD CONSTRAINT FK_3BE8F4D2A45D7E6A FOREIGN KEY (purchase_order_id) REFERENCES purchase_order (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE purchase_order_vehicle ADD CONSTRAINT FK_3BE8F4D2545317D1 FOREIGN KEY (vehicle_id) REFERENCES vehicle (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE document ADD purchase_order_id INT DEFAULT NULL AFTER maintenance_id');
        $this->addSql('ALTER TABLE document ADD CONSTRAINT FK_D8698A76A45D7E6A FOREIGN KEY (purchase_order_id) REFERENCES purchase_order (id)');
        $this->addSql('CREATE INDEX IDX_D8698A76A45D7E6A ON document (purchase_order_id)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE document DROP FOREIGN KEY FK_D8698A76A45D7E6A');
        $this->addSql('DROP INDEX IDX_D8698A76A45D7E6A ON document');
        $this->addSql('ALTER TABLE document DROP purchase_order_id');
        $this->addSql('DROP TABLE purchase_order_vehicle');
        $this->addSql('DROP TABLE purchase_order');
        $this->addSql('DROP TABLE supplier');
    }
}
