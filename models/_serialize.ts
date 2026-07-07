import "server-only";

import mongoose, { type Schema } from "mongoose";

/**
 * Shared Mongoose serializer + model registry for the model layer.
 *
 * Each read is serialized via `toDTO` back to the shape the UI already expects
 * (`$id`, `$createdAt`, `$updatedAt`) so the database is decoupled from every
 * component. Use `.lean()` in services and pass results through `toDTO`.
 *
 * IMPORTANT - why models are exposed through the loose `Mdl` surface below and
 * `toDTO` accepts `unknown`: Mongoose's real `Model<T>` / `Query` / `FilterQuery<T>`
 * types are deeply-recursive conditional+mapped types. Instantiating them at every
 * `.find()/.lean()` call site across all 9 models makes `next build`'s type-checker
 * blow past an 8 GB heap (OOM). We therefore erase that surface: reads come back as
 * `unknown` and are re-typed by `toDTO`/`toDTOs`, which is exactly how every call
 * site already consumes them. Do NOT reintroduce Mongoose's generic model/query
 * types (no `Model<T>`, no typed `.lean<T>()`, no `FilterQuery<T>` annotations).
 */

// ---- Serializer -------------------------------------------------------------
interface BaseDoc {
  _id?: unknown;
  __v?: unknown;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

function iso(v: Date | string | undefined): string {
  if (!v) return new Date(0).toISOString();
  return v instanceof Date ? v.toISOString() : v;
}

/** Map a lean Mongo document to the app DTO shape. Input is `unknown` on
 *  purpose so call sites don't force expensive Mongoose type checks. */
export function toDTO<T>(doc: unknown): T | null {
  if (!doc) return null;
  const { _id, __v, createdAt, updatedAt, ...rest } = doc as BaseDoc;
  void __v;
  return {
    $id: _id != null ? String(_id) : "",
    $createdAt: iso(createdAt),
    $updatedAt: iso(updatedAt),
    ...rest,
  } as T;
}

export function toDTOs<T>(docs: unknown[]): T[] {
  return docs.map((d) => toDTO<T>(d)).filter((d): d is T => d !== null);
}

// ---- Loose model surface (see header - keeps `next build` under 8 GB) --------
/**
 * A thenable stand-in for a Mongoose `Query`. Every chainable method returns the
 * same loose query; awaiting yields `R`. Intentionally free of Mongoose's real
 * generic query types.
 */
interface LooseQuery<R> extends PromiseLike<R> {
  lean(): LooseQuery<R>;
  sort(spec?: unknown): LooseQuery<R>;
  limit(n?: number): LooseQuery<R>;
  skip(n?: number): LooseQuery<R>;
  select(fields?: unknown): LooseQuery<R>;
  populate(path?: unknown): LooseQuery<R>;
  session(s?: unknown): LooseQuery<R>;
  exec(): Promise<R>;
}

/** A created/hydrated document - only the members call sites actually touch. */
interface LooseDoc {
  toObject(): unknown;
  save(): Promise<unknown>;
  [key: string]: unknown;
}

/**
 * Hand-written model surface. Reads resolve to `unknown`/`unknown[]` (re-typed by
 * `toDTO`/`toDTOs`); writes resolve loosely. Exposes only the methods the app
 * uses. Extend this - do NOT reach for Mongoose's `Model<T>`.
 */
export interface Mdl {
  find(filter?: unknown, projection?: unknown, options?: unknown): LooseQuery<unknown[]>;
  findOne(filter?: unknown, projection?: unknown, options?: unknown): LooseQuery<unknown>;
  findById(id?: unknown, projection?: unknown, options?: unknown): LooseQuery<unknown>;
  findOneAndUpdate(filter?: unknown, update?: unknown, options?: unknown): LooseQuery<unknown>;
  findByIdAndUpdate(id?: unknown, update?: unknown, options?: unknown): LooseQuery<unknown>;
  findByIdAndDelete(id?: unknown, options?: unknown): LooseQuery<unknown>;
  countDocuments(filter?: unknown): LooseQuery<number>;
  distinct(field: string, filter?: unknown): LooseQuery<unknown[]>;
  aggregate(pipeline?: unknown[]): LooseQuery<unknown[]>;
  create(doc: unknown): Promise<LooseDoc>;
  insertMany(docs: unknown, options?: unknown): Promise<unknown[]>;
  updateOne(filter?: unknown, update?: unknown, options?: unknown): Promise<unknown>;
  updateMany(filter?: unknown, update?: unknown, options?: unknown): Promise<unknown>;
  deleteOne(filter?: unknown, options?: unknown): Promise<unknown>;
  deleteMany(filter?: unknown, options?: unknown): Promise<unknown>;
  bulkWrite(ops: unknown[], options?: unknown): Promise<unknown>;
  syncIndexes(options?: unknown): Promise<unknown>;
  createIndexes(): Promise<unknown>;
  collection: { name: string };
  schema: Schema;
  modelName: string;
}

/** Register a model once (reused across HMR reloads) behind the loose surface. */
export function model(name: string, schema: Schema, collection: string): Mdl {
  return (mongoose.models[name] ??
    mongoose.model(name, schema, collection)) as unknown as Mdl;
}
