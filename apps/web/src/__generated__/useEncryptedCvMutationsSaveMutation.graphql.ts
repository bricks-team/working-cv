/**
 * @generated SignedSource<<4579e39e34f6fcd9f9542ca20d3f4412>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type EncryptedDocumentInput = {
  algorithm: string;
  ciphertext: string;
  nonce: string;
  schemaVersion: number;
  version: number;
};
export type useEncryptedCvMutationsSaveMutation$variables = {
  input: EncryptedDocumentInput;
};
export type useEncryptedCvMutationsSaveMutation$data = {
  readonly saveEncryptedDocument: {
    readonly id: string;
  } | null | undefined;
};
export type useEncryptedCvMutationsSaveMutation = {
  response: useEncryptedCvMutationsSaveMutation$data;
  variables: useEncryptedCvMutationsSaveMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      }
    ],
    "concreteType": "Cv",
    "kind": "LinkedField",
    "name": "saveEncryptedDocument",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "id",
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "useEncryptedCvMutationsSaveMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "useEncryptedCvMutationsSaveMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "425895772db17daada025427ade28914",
    "id": null,
    "metadata": {},
    "name": "useEncryptedCvMutationsSaveMutation",
    "operationKind": "mutation",
    "text": "mutation useEncryptedCvMutationsSaveMutation(\n  $input: EncryptedDocumentInput!\n) {\n  saveEncryptedDocument(input: $input) {\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "9e561ec7955e87e767758506fb021201";

export default node;
