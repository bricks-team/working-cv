import type { Dialog } from "./dialog";

type Expect<Value extends true> = Value;
type HasKey<Value, Key extends PropertyKey> = Key extends keyof Value ? true : false;
type Not<Value extends boolean> = Value extends true ? false : true;

type DialogApi = typeof Dialog;
type HasBody = Expect<HasKey<DialogApi, "Body">>;
type HasContent = Expect<HasKey<DialogApi, "Content">>;
type HasRoot = Expect<HasKey<DialogApi, "Root">>;
type RejectsBackdrop = Expect<Not<HasKey<DialogApi, "Backdrop">>>;
type RejectsPortal = Expect<Not<HasKey<DialogApi, "Portal">>>;

export type DialogTypeContracts = [HasBody, HasContent, HasRoot, RejectsBackdrop, RejectsPortal];
