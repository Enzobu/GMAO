<?php

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;

use ApiPlatform\Metadata\Delete;

use ApiPlatform\Metadata\Get;

use ApiPlatform\Metadata\GetCollection;

use ApiPlatform\Metadata\Patch;

use ApiPlatform\Metadata\Post;

use Symfony\Component\Serializer\Annotation\Groups;

use App\ApiPlatform\State\PartTypeStateProcessor;
use App\Repository\PartTypeRepository;
use App\Security\SecurityExpression;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Bridge\Doctrine\Validator\Constraints\UniqueEntity;

#[ApiResource(
    operations: [
        new GetCollection(
            security: SecurityExpression::ROLE_USER,
            paginationEnabled: false,
        ),
        new Get(security: SecurityExpression::ROLE_USER),
        new Post(security: SecurityExpression::ROLE_ADMIN),
        new Patch(security: SecurityExpression::ROLE_ADMIN),
        new Delete(security: SecurityExpression::ROLE_ADMIN),
    ],
    normalizationContext: ['groups' => ['part_type:read']],
    denormalizationContext: ['groups' => ['part_type:write']],
    processor: PartTypeStateProcessor::class,
)]
#[ORM\Entity(repositoryClass: PartTypeRepository::class)]
#[UniqueEntity(fields: ['name'], message: 'Ce type de pièce existe déjà.')]
class PartType
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['part_type:read', 'part:read', 'maintenance:read'])]
    private ?int $id = null;

    #[ORM\Column(length: 255, unique: true)]
    #[Groups(['part_type:read', 'part_type:write', 'part:read', 'maintenance:read'])]
    #[Assert\NotBlank(message: 'Le nom est obligatoire.')]
    private ?string $name = null;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    #[Groups(['part_type:read', 'part_type:write'])]
    private ?string $description = null;

    /**
     * @var Collection<int, Part>
     */
    #[ORM\OneToMany(targetEntity: Part::class, mappedBy: 'partType')]
    #[Groups(['part_type:read'])]
    private Collection $parts;

    #[ORM\Column(options: ['default' => false])]
    #[Groups(['part_type:read', 'part_type:write'])]
    private bool $isDeleted = false;

    public function __construct()
    {
        $this->parts = new ArrayCollection();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getName(): ?string
    {
        return $this->name;
    }

    public function setName(string $name): static
    {
        $this->name = $name;

        return $this;
    }

    public function getDescription(): ?string
    {
        return $this->description;
    }

    public function setDescription(?string $description): static
    {
        $this->description = $description;

        return $this;
    }

    /**
     * @return Collection<int, Part>
     */
    public function getParts(): Collection
    {
        return $this->parts;
    }

    public function addPart(Part $part): static
    {
        if (!$this->parts->contains($part)) {
            $this->parts->add($part);
            $part->setPartType($this);
        }

        return $this;
    }

    public function removePart(Part $part): static
    {
        if (
            $this->parts->removeElement($part)
            && $part->getPartType() === $this
        ) {
            $part->setPartType(null);
        }

        return $this;
    }

    public function isDeleted(): bool
    {
        return $this->isDeleted;
    }

    public function setIsDeleted(bool $isDeleted): static
    {
        $this->isDeleted = $isDeleted;

        return $this;
    }
}
