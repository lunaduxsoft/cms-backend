import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';

export function IsSafeRegex(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'isSafeRegex',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any, args: ValidationArguments) {
          if (typeof value !== 'string') return false;
          return isSafeRegex(value);
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must be a safe and valid regex pattern`;
        },
      },
    });
  };
}

export function isSafeRegex(pattern: string): boolean {
  try {
    new RegExp(pattern);
  } catch {
    return false;
  }

  if (pattern.length > 200) return false;

  const riskyPatterns = [/\(.+\)\+/, /\(.+\)\*/, /(\+|\*|\?){2,}/, /\.\*/];

  for (const risky of riskyPatterns) {
    if (risky.test(pattern)) return false;
  }

  return true;
}
