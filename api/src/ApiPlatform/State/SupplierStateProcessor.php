<?php

namespace App\ApiPlatform\State;

use ApiPlatform\Metadata\DeleteOperationInterface;
use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\Supplier;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/**
 * @implements ProcessorInterface<Supplier, Supplier|null>
 */
final readonly class SupplierStateProcessor implements ProcessorInterface
{
    public function __construct(
        private EntityManagerInterface $entityManager,
    ) {}

    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): ?Supplier
    {
        if (!$data instanceof Supplier) {
            return null;
        }

        if ($operation instanceof DeleteOperationInterface) {
            foreach ($data->getOrders() as $order) {
                if (!$order->isDeleted()) {
                    throw new ConflictHttpException('Impossible de supprimer ce fournisseur : des commandes l\'utilisent encore.');
                }
            }

            $data->setIsDeleted(true);
            $this->entityManager->flush();

            return null;
        }

        if ($data->getId() === null) {
            $this->entityManager->persist($data);
        }

        $this->entityManager->flush();

        return $data;
    }
}
