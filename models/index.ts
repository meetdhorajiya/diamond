/**
 * Model layer barrel. Import models and serializers from `@/models`.
 *
 * Each entity lives in its own file (user.ts, order.ts, product.ts, …) and is
 * registered through the shared loose surface in `_serialize.ts` (see that file
 * for why the models are intentionally untyped — it keeps `next build` under an
 * 8 GB heap).
 */
export { toDTO, toDTOs, type Mdl } from "./_serialize";
export * from "./user";
export * from "./address";
export * from "./category";
export * from "./product";
export * from "./order";
export * from "./review";
export * from "./cms";
export * from "./banner";
export * from "./admin-user";
export * from "./settings";
