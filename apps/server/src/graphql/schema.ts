import { builder } from "./builder";
import "./types";
import "./mutations";

export const schema = builder.toSchema();
