<?php

namespace App\Tests\Unit\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\GetCollection;
use App\Entity\Part;
use App\Entity\PartType;
use App\Tests\Unit\Support\UnitValidator;
use PHPUnit\Framework\TestCase;
use Symfony\Bridge\Doctrine\Validator\Constraints\UniqueEntity;

final class PartTypeTest extends TestCase
{
    public function testAccessorsAndSoftDeleteFlag(): void
    {
        $type = (new PartType())
            ->setName('Freinage')
            ->setDescription('Pieces de freinage')
            ->setIsDeleted(true);

        self::assertSame('Freinage', $type->getName());
        self::assertSame('Pieces de freinage', $type->getDescription());
        self::assertTrue($type->isDeleted());
    }

    public function testNameMustBeUnique(): void
    {
        $uniqueEntityAttributes = (new \ReflectionClass(PartType::class))
            ->getAttributes(UniqueEntity::class);

        self::assertCount(1, $uniqueEntityAttributes);
        $attribute = $uniqueEntityAttributes[0]->newInstance();

        self::assertSame(['name'], $attribute->fields);
        self::assertSame('Ce type de pièce existe déjà.', $attribute->message);
    }

    public function testCollectionIsNotPaginated(): void
    {
        $resourceAttributes = (new \ReflectionClass(PartType::class))
            ->getAttributes(ApiResource::class);

        self::assertCount(1, $resourceAttributes);

        foreach ($resourceAttributes[0]->newInstance()->getOperations() as $operation) {
            if ($operation instanceof GetCollection) {
                self::assertFalse($operation->getPaginationEnabled());

                return;
            }
        }

        self::fail('GetCollection operation not found.');
    }

    public function testPartRelationIsBidirectional(): void
    {
        $type = new PartType();
        $part = new Part();

        $type->addPart($part);

        self::assertTrue($type->getParts()->contains($part));
        self::assertSame($type, $part->getPartType());

        $type->removePart($part);

        self::assertFalse($type->getParts()->contains($part));
        self::assertNull($part->getPartType());
    }

    public function testRequiredFieldsAreValidated(): void
    {
        $violations = UnitValidator::create()->validate(new PartType());

        self::assertEqualsCanonicalizing(['name'], array_map(static fn ($v): string => $v->getPropertyPath(), iterator_to_array($violations)));
    }
}
