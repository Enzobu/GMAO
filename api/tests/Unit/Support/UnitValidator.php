<?php

namespace App\Tests\Unit\Support;

use Symfony\Bridge\Doctrine\Validator\Constraints\UniqueEntityValidator;
use Symfony\Component\Validator\Constraint;
use Symfony\Component\Validator\ConstraintValidatorFactory;
use Symfony\Component\Validator\ConstraintValidatorInterface;
use Symfony\Component\Validator\Validation;
use Symfony\Component\Validator\Validator\ValidatorInterface;

/**
 * Attribute-mapped validator for unit tests. UniqueEntity needs a database,
 * so it is replaced by a no-op: uniqueness is covered by the API collections.
 */
final class UnitValidator
{
    public static function create(): ValidatorInterface
    {
        $noop = new class() implements ConstraintValidatorInterface {
            public function initialize(\Symfony\Component\Validator\Context\ExecutionContextInterface $context): void
            {
            }

            public function validate(mixed $value, Constraint $constraint): void
            {
            }
        };

        $factory = new class($noop) extends ConstraintValidatorFactory {
            public function __construct(private readonly ConstraintValidatorInterface $noop)
            {
                parent::__construct();
            }

            public function getInstance(Constraint $constraint): ConstraintValidatorInterface
            {
                return 'doctrine.orm.validator.unique' === $constraint->validatedBy() ? $this->noop : parent::getInstance($constraint);
            }
        };

        return Validation::createValidatorBuilder()
            ->enableAttributeMapping()
            ->setConstraintValidatorFactory($factory)
            ->getValidator();
    }
}
