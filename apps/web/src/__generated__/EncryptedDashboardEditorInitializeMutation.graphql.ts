/**
 * @generated SignedSource<<c24373f1cb746ef8b272bd5a979cc816>>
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
export type EncryptedDashboardEditorInitializeMutation$variables = {
  input: EncryptedDocumentInput;
};
export type EncryptedDashboardEditorInitializeMutation$data = {
  readonly saveEncryptedDocument: {
    readonly id: string;
  } | null | undefined;
};
export type EncryptedDashboardEditorInitializeMutation = {
  response: EncryptedDashboardEditorInitializeMutation$data;
  variables: EncryptedDashboardEditorInitializeMutation$variables;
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
    "name": "EncryptedDashboardEditorInitializeMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "EncryptedDashboardEditorInitializeMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "699551524a2037250c491933ca895376",
    "id": null,
    "metadata": {},
    "name": "EncryptedDashboardEditorInitializeMutation",
    "operationKind": "mutation",
    "text": "mutation EncryptedDashboardEditorInitializeMutation(\n  $input: EncryptedDocumentInput!\n) {\n  saveEncryptedDocument(input: $input) {\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "8c0e21c2ea05cd80e35758bba23fa544";

export default node;
