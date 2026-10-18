import type { ownerData } from "./owner-data";

type Expect<Value extends true> = Value;
type Data = ReturnType<typeof ownerData>;
type Operations = Omit<Data, "userId">;
type AsyncOperations = {
  [Key in keyof Operations]: ReturnType<Operations[Key]> extends Promise<unknown> ? true : false;
}[keyof Operations];
type NoQueryBuilders = Expect<AsyncOperations extends true ? true : false>;
type NoRawDatabase = Expect<"db" extends keyof Data ? false : true>;
type NoTargetOwner = Expect<Parameters<Data["document"]> extends [] ? true : false>;
type NoProfileOwner = Expect<
  "id" extends keyof Parameters<Data["updateProfile"]>[0] ? false : true
>;
type NoPublicationOwner = Expect<
  "userId" extends keyof Parameters<Data["publish"]>[0] ? false : true
>;

export type OwnerDataContracts = [
  NoQueryBuilders,
  NoRawDatabase,
  NoTargetOwner,
  NoProfileOwner,
  NoPublicationOwner,
];
