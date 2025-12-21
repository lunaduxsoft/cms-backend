const ORDER_KEY = Symbol.for('order_key');

type Constructor<T = any> = new (...args: any[]) => T;

let autoIncrementOrder = new Map<Constructor, number>(); // Tracks order per entity

export function Order(value?: number): PropertyDecorator {
  return (target: Object, propertyKey: string | symbol) => {
    const ctor = target.constructor as Constructor;
    if (!autoIncrementOrder.has(ctor)) {
      autoIncrementOrder.set(ctor, 1); // Start ordering from 1 per entity
    }

    const currentOrder = autoIncrementOrder.get(ctor)!;

    const orderToUse = value ?? currentOrder;
    Reflect.defineMetadata(ORDER_KEY, orderToUse, target, propertyKey);

    if (value === undefined) {
      autoIncrementOrder.set(ctor, currentOrder + 1);
    }
  };
}

export function getOrder(
  target: unknown,
  propertyKey: string | symbol,
  defaultVal = 9999,
) {
  if (typeof target !== 'object' || target === null) {
    return defaultVal;
  }

  const result = Reflect.getMetadata(ORDER_KEY, target, propertyKey);
  if (typeof result === 'number') {
    return result;
  }

  return defaultVal;
}
