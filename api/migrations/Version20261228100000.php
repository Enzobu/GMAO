<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Intervention dates carry no time of day: planned, started, finished and next due
 * dates become DATE columns. The time part of existing rows is dropped (the date
 * kept is the one stored, i.e. the UTC date).
 */
final class Version20261228100000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Turn the maintenance planned/started/finished/next due columns into dates (no time)';
    }

    // MariaDB DDL statements are not transactional (implicit commit).
    public function isTransactional(): bool
    {
        return false;
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE maintenance CHANGE started_at started_at DATE DEFAULT NULL COMMENT \'(DC2Type:date_immutable)\', CHANGE finished_at finished_at DATE DEFAULT NULL COMMENT \'(DC2Type:date_immutable)\', CHANGE planned_at planned_at DATE DEFAULT NULL COMMENT \'(DC2Type:date_immutable)\', CHANGE next_due_at next_due_at DATE DEFAULT NULL COMMENT \'(DC2Type:date_immutable)\'');
    }

    public function down(Schema $schema): void
    {
        // The time of day is not recoverable: dates come back at midnight.
        $this->addSql('ALTER TABLE maintenance CHANGE started_at started_at DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', CHANGE finished_at finished_at DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', CHANGE planned_at planned_at DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\', CHANGE next_due_at next_due_at DATETIME DEFAULT NULL COMMENT \'(DC2Type:datetime_immutable)\'');
    }
}
