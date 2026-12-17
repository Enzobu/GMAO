<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;
use Doctrine\Migrations\Exception\IrreversibleMigration;

/**
 * Baseline: schema of release 1.5.2 (everything created before versioned migrations).
 *
 * Production and pre-production already have this schema (built with
 * doctrine:schema:update), so the baseline is skipped there instead of failing or
 * touching anything. Charset/collation are explicit (utf8mb4_unicode_ci), exactly like
 * the tables created by schema:update, so a new database matches production.
 */
final class Version20261217100000 extends AbstractMigration
{
    private const TABLES = ['inspection_center', 'maintenance_type', 'maintenance_part', 'vehicle', 'maintenance', 'part', 'part_vehicle', 'reset_password_request', 'user', 'address', 'reminder_notification', 'maintenance_plan', 'vehicle_insurance', 'part_type', 'vehicle_inspection', 'document', 'messenger_messages'];

    public function getDescription(): string
    {
        return 'Baseline: schema of release 1.5.2';
    }

    // MariaDB DDL statements are not transactional (implicit commit).
    public function isTransactional(): bool
    {
        return false;
    }

    public function up(Schema $schema): void
    {
        $existing = array_filter(
            self::TABLES,
            fn (string $table): bool => $this->sm->tablesExist([$table]),
        );

        // Existing database: nothing to do, the version is simply recorded as executed.
        $this->skipIf(
            count($existing) === count(self::TABLES),
            'Schema already present (existing database): baseline skipped.',
        );

        // Partial schema: refuse to guess, a human must look at it.
        $this->abortIf(
            count($existing) > 0,
            'Database partially initialized ('.implode(', ', $existing).'): baseline refused. Check the schema manually.',
        );

        $this->addSql('CREATE TABLE inspection_center (id INT AUTO_INCREMENT NOT NULL, address_id INT NOT NULL, name VARCHAR(255) NOT NULL, phone VARCHAR(255) DEFAULT NULL, email VARCHAR(255) DEFAULT NULL, is_deleted TINYINT(1) DEFAULT 0 NOT NULL, UNIQUE INDEX UNIQ_723CAC895E237E06 (name), UNIQUE INDEX UNIQ_723CAC89F5B7AF75 (address_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE maintenance_type (id INT AUTO_INCREMENT NOT NULL, name VARCHAR(255) NOT NULL, description LONGTEXT DEFAULT NULL, is_deleted TINYINT(1) DEFAULT 0 NOT NULL, UNIQUE INDEX UNIQ_43CD37E55E237E06 (name), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE maintenance_part (id INT AUTO_INCREMENT NOT NULL, maintenance_id INT NOT NULL, part_id INT NOT NULL, quantity INT NOT NULL, notes LONGTEXT DEFAULT NULL, created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', updated_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', INDEX IDX_861C100AF6C202BC (maintenance_id), INDEX IDX_861C100A4CE34BEC (part_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE vehicle (id INT AUTO_INCREMENT NOT NULL, user_id INT NOT NULL, name VARCHAR(255) NOT NULL, registration VARCHAR(20) NOT NULL, brand VARCHAR(100) NOT NULL, model VARCHAR(150) NOT NULL, type VARCHAR(255) DEFAULT NULL, year SMALLINT DEFAULT NULL, vin VARCHAR(17) DEFAULT NULL, engine VARCHAR(255) DEFAULT NULL, fuel_type VARCHAR(255) DEFAULT NULL, transmission VARCHAR(255) DEFAULT NULL, last_mileage INT DEFAULT NULL, color VARCHAR(255) DEFAULT NULL, purchase_date DATE DEFAULT NULL COMMENT \'(DC2Type:date_immutable)\', purchase_price NUMERIC(10, 2) DEFAULT NULL, status VARCHAR(255) DEFAULT \'active\' NOT NULL, is_deleted TINYINT(1) DEFAULT 0 NOT NULL, UNIQUE INDEX UNIQ_1B80E48662A8A7A7 (registration), UNIQUE INDEX UNIQ_1B80E486B1085141 (vin), INDEX IDX_1B80E486A76ED395 (user_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE maintenance (id INT AUTO_INCREMENT NOT NULL, vehicle_id INT NOT NULL, maintenance_type_id INT NOT NULL, mileage INT DEFAULT NULL, started_at DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', finished_at DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', planned_at DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', status VARCHAR(255) NOT NULL, is_external TINYINT(1) DEFAULT 0 NOT NULL, notes LONGTEXT DEFAULT NULL, next_due_mileage INT DEFAULT NULL, next_due_at DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', updated_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', is_deleted TINYINT(1) DEFAULT 0 NOT NULL, INDEX IDX_2F84F8E9545317D1 (vehicle_id), INDEX IDX_2F84F8E9BCBAC901 (maintenance_type_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE part (id INT AUTO_INCREMENT NOT NULL, part_type_id INT NOT NULL, quantity INT NOT NULL, note LONGTEXT DEFAULT NULL, created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', updated_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', is_deleted TINYINT(1) DEFAULT 0 NOT NULL, INDEX IDX_490F70C645107B98 (part_type_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE part_vehicle (part_id INT NOT NULL, vehicle_id INT NOT NULL, INDEX IDX_9BDC138D4CE34BEC (part_id), INDEX IDX_9BDC138D545317D1 (vehicle_id), PRIMARY KEY(part_id, vehicle_id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE reset_password_request (id INT AUTO_INCREMENT NOT NULL, user_id INT NOT NULL, selector VARCHAR(20) NOT NULL, hashed_token VARCHAR(100) NOT NULL, requested_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', expires_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', INDEX IDX_7CE748AA76ED395 (user_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE user (id INT AUTO_INCREMENT NOT NULL, address_id INT DEFAULT NULL, email VARCHAR(180) NOT NULL, roles JSON NOT NULL COMMENT \'(DC2Type:json)\', password VARCHAR(255) DEFAULT NULL, firstname VARCHAR(255) NOT NULL, lastname VARCHAR(255) NOT NULL, is_deleted TINYINT(1) DEFAULT 0 NOT NULL, UNIQUE INDEX UNIQ_8D93D649F5B7AF75 (address_id), UNIQUE INDEX UNIQ_IDENTIFIER_EMAIL (email), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE address (id INT AUTO_INCREMENT NOT NULL, line1 VARCHAR(255) NOT NULL, line2 VARCHAR(255) DEFAULT NULL, postal_code VARCHAR(255) NOT NULL, city VARCHAR(255) NOT NULL, country VARCHAR(255) NOT NULL, PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE reminder_notification (id INT AUTO_INCREMENT NOT NULL, target_type VARCHAR(30) NOT NULL, target_id INT NOT NULL, deadline DATE NOT NULL COMMENT \'(DC2Type:date_immutable)\', time_to_deadline VARCHAR(20) NOT NULL, sent_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', UNIQUE INDEX uniq_reminder_notification_target (target_type, target_id, deadline, time_to_deadline), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE maintenance_plan (id INT AUTO_INCREMENT NOT NULL, vehicle_id INT NOT NULL, maintenance_type_id INT NOT NULL, interval_mileage INT DEFAULT NULL, interval_months INT DEFAULT NULL, last_done_at DATE DEFAULT NULL COMMENT \'(DC2Type:date_immutable)\', last_done_mileage INT DEFAULT NULL, is_deleted TINYINT(1) DEFAULT 0 NOT NULL, created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', updated_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', INDEX IDX_12493BB1545317D1 (vehicle_id), INDEX IDX_12493BB1BCBAC901 (maintenance_type_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE vehicle_insurance (id INT AUTO_INCREMENT NOT NULL, vehicle_id INT NOT NULL, provider_name VARCHAR(255) NOT NULL, policy_number VARCHAR(255) DEFAULT NULL, start_date DATE DEFAULT NULL COMMENT \'(DC2Type:date_immutable)\', end_date DATE DEFAULT NULL COMMENT \'(DC2Type:date_immutable)\', payment_frequency VARCHAR(255) NOT NULL, is_active TINYINT(1) DEFAULT 1 NOT NULL, created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', updated_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', is_deleted TINYINT(1) DEFAULT 0 NOT NULL, INDEX IDX_93B1EA1E545317D1 (vehicle_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE part_type (id INT AUTO_INCREMENT NOT NULL, name VARCHAR(255) NOT NULL, description LONGTEXT DEFAULT NULL, is_deleted TINYINT(1) DEFAULT 0 NOT NULL, UNIQUE INDEX UNIQ_F67629A45E237E06 (name), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE vehicle_inspection (id INT AUTO_INCREMENT NOT NULL, vehicle_id INT NOT NULL, center_id INT NOT NULL, inspection_date DATE NOT NULL COMMENT \'(DC2Type:date_immutable)\', valid_until DATE NOT NULL COMMENT \'(DC2Type:date_immutable)\', mileage INT DEFAULT NULL, result VARCHAR(255) NOT NULL, counter_visit_required TINYINT(1) DEFAULT 0 NOT NULL, counter_visit_due_at DATE DEFAULT NULL COMMENT \'(DC2Type:date_immutable)\', notes LONGTEXT DEFAULT NULL, created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', updated_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', is_deleted TINYINT(1) DEFAULT 0 NOT NULL, INDEX IDX_7C63BB18545317D1 (vehicle_id), INDEX IDX_7C63BB185932F377 (center_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE document (id INT AUTO_INCREMENT NOT NULL, vehicle_id INT DEFAULT NULL, vehicle_insurance_id INT DEFAULT NULL, vehicle_inspection_id INT DEFAULT NULL, user_id INT DEFAULT NULL, part_id INT DEFAULT NULL, maintenance_id INT DEFAULT NULL, name VARCHAR(255) NOT NULL, original_filename VARCHAR(255) DEFAULT NULL, stored_filename VARCHAR(255) DEFAULT NULL, deleted_stored_filename VARCHAR(255) DEFAULT NULL, mime_type VARCHAR(100) DEFAULT NULL, size INT DEFAULT NULL, extension VARCHAR(20) DEFAULT NULL, description LONGTEXT DEFAULT NULL, is_deleted TINYINT(1) DEFAULT 0 NOT NULL, public_id VARCHAR(36) NOT NULL, created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', updated_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', UNIQUE INDEX UNIQ_D8698A76B5B48B91 (public_id), INDEX IDX_D8698A76545317D1 (vehicle_id), INDEX IDX_D8698A76680ED3A5 (vehicle_insurance_id), INDEX IDX_D8698A76A7FE7015 (vehicle_inspection_id), INDEX IDX_D8698A76A76ED395 (user_id), INDEX IDX_D8698A764CE34BEC (part_id), INDEX IDX_D8698A76F6C202BC (maintenance_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE messenger_messages (id BIGINT AUTO_INCREMENT NOT NULL, body LONGTEXT NOT NULL, headers LONGTEXT NOT NULL, queue_name VARCHAR(190) NOT NULL, created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', available_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', delivered_at DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', INDEX IDX_75EA56E0FB7336F0 (queue_name), INDEX IDX_75EA56E0E3BD61CE (available_at), INDEX IDX_75EA56E016BA31DB (delivered_at), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE inspection_center ADD CONSTRAINT FK_723CAC89F5B7AF75 FOREIGN KEY (address_id) REFERENCES address (id)');
        $this->addSql('ALTER TABLE maintenance_part ADD CONSTRAINT FK_861C100AF6C202BC FOREIGN KEY (maintenance_id) REFERENCES maintenance (id)');
        $this->addSql('ALTER TABLE maintenance_part ADD CONSTRAINT FK_861C100A4CE34BEC FOREIGN KEY (part_id) REFERENCES part (id)');
        $this->addSql('ALTER TABLE vehicle ADD CONSTRAINT FK_1B80E486A76ED395 FOREIGN KEY (user_id) REFERENCES user (id)');
        $this->addSql('ALTER TABLE maintenance ADD CONSTRAINT FK_2F84F8E9545317D1 FOREIGN KEY (vehicle_id) REFERENCES vehicle (id)');
        $this->addSql('ALTER TABLE maintenance ADD CONSTRAINT FK_2F84F8E9BCBAC901 FOREIGN KEY (maintenance_type_id) REFERENCES maintenance_type (id)');
        $this->addSql('ALTER TABLE part ADD CONSTRAINT FK_490F70C645107B98 FOREIGN KEY (part_type_id) REFERENCES part_type (id)');
        $this->addSql('ALTER TABLE part_vehicle ADD CONSTRAINT FK_9BDC138D4CE34BEC FOREIGN KEY (part_id) REFERENCES part (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE part_vehicle ADD CONSTRAINT FK_9BDC138D545317D1 FOREIGN KEY (vehicle_id) REFERENCES vehicle (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE reset_password_request ADD CONSTRAINT FK_7CE748AA76ED395 FOREIGN KEY (user_id) REFERENCES user (id)');
        $this->addSql('ALTER TABLE user ADD CONSTRAINT FK_8D93D649F5B7AF75 FOREIGN KEY (address_id) REFERENCES address (id)');
        $this->addSql('ALTER TABLE maintenance_plan ADD CONSTRAINT FK_12493BB1545317D1 FOREIGN KEY (vehicle_id) REFERENCES vehicle (id)');
        $this->addSql('ALTER TABLE maintenance_plan ADD CONSTRAINT FK_12493BB1BCBAC901 FOREIGN KEY (maintenance_type_id) REFERENCES maintenance_type (id)');
        $this->addSql('ALTER TABLE vehicle_insurance ADD CONSTRAINT FK_93B1EA1E545317D1 FOREIGN KEY (vehicle_id) REFERENCES vehicle (id)');
        $this->addSql('ALTER TABLE vehicle_inspection ADD CONSTRAINT FK_7C63BB18545317D1 FOREIGN KEY (vehicle_id) REFERENCES vehicle (id)');
        $this->addSql('ALTER TABLE vehicle_inspection ADD CONSTRAINT FK_7C63BB185932F377 FOREIGN KEY (center_id) REFERENCES inspection_center (id)');
        $this->addSql('ALTER TABLE document ADD CONSTRAINT FK_D8698A76545317D1 FOREIGN KEY (vehicle_id) REFERENCES vehicle (id)');
        $this->addSql('ALTER TABLE document ADD CONSTRAINT FK_D8698A76680ED3A5 FOREIGN KEY (vehicle_insurance_id) REFERENCES vehicle_insurance (id)');
        $this->addSql('ALTER TABLE document ADD CONSTRAINT FK_D8698A76A7FE7015 FOREIGN KEY (vehicle_inspection_id) REFERENCES vehicle_inspection (id)');
        $this->addSql('ALTER TABLE document ADD CONSTRAINT FK_D8698A76A76ED395 FOREIGN KEY (user_id) REFERENCES user (id)');
        $this->addSql('ALTER TABLE document ADD CONSTRAINT FK_D8698A764CE34BEC FOREIGN KEY (part_id) REFERENCES part (id)');
        $this->addSql('ALTER TABLE document ADD CONSTRAINT FK_D8698A76F6C202BC FOREIGN KEY (maintenance_id) REFERENCES maintenance (id)');
    }

    public function down(Schema $schema): void
    {
        throw new IrreversibleMigration('The baseline cannot be reverted: restore a backup instead.');
    }
}
