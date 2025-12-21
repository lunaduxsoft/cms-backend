import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

export function OnlyOnePresent(
  property1: string,
  property2: string,
  validationOptions?: ValidationOptions,
) {
  return function (object: any, propertyName: string) {
    registerDecorator({
      name: 'OnlyOnePresent',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(_value: any, args: ValidationArguments) {
          const obj = args.object as any;
          const hasFirst =
            obj[property1] !== undefined && obj[property1] !== null;
          const hasSecond =
            obj[property2] !== undefined && obj[property2] !== null;
          return !(hasFirst && hasSecond) || (!hasFirst && !hasSecond); // pratham//allow if neither property is present, otherwise enforce one property
        },
        defaultMessage(args: ValidationArguments) {
          return `Only one of '${property1}' or '${property2}' must be provided.`;
        },
      },
    });
  };
}
