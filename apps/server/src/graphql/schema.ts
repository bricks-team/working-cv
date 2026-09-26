import { builder } from "./builder";
import "./types";
import "./mutations";
import "./career-workflows";

export const schema = builder.toSchema();
