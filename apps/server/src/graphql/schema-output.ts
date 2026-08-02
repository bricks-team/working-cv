import { lexicographicSortSchema, printSchema, type GraphQLSchema } from "graphql";

export function printSchemaContract(schema: GraphQLSchema) {
  return `${printSchema(lexicographicSortSchema(schema)).trimEnd()}\n`;
}
