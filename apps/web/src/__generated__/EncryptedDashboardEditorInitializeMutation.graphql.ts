/**
 * @generated SignedSource<<05b99cfb60c86fca39587cd0201f87d8>>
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
  documentKey?: string | null | undefined;
  input: EncryptedDocumentInput;
};
export type EncryptedDashboardEditorInitializeMutation$data = {
  readonly saveEncryptedDocument: {
    readonly accountRecovery: {
      readonly available: boolean;
      readonly enabled: boolean;
    };
    readonly id: string;
  } | null | undefined;
};
export type EncryptedDashboardEditorInitializeMutation = {
  response: EncryptedDashboardEditorInitializeMutation$data;
  variables: EncryptedDashboardEditorInitializeMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "documentKey"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "input"
},
v2 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "documentKey",
        "variableName": "documentKey"
      },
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
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "AccountRecovery",
        "kind": "LinkedField",
        "name": "accountRecovery",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "available",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "enabled",
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "EncryptedDashboardEditorInitializeMutation",
    "selections": (v2/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v1/*:: as any*/),
      (v0/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "EncryptedDashboardEditorInitializeMutation",
    "selections": (v2/*:: as any*/)
  },
  "params": {
    "cacheID": "32dbf0c190f041a26c9f7ba79f52de9c",
    "id": null,
    "metadata": {},
    "name": "EncryptedDashboardEditorInitializeMutation",
    "operationKind": "mutation",
    "text": "mutation EncryptedDashboardEditorInitializeMutation(\n  $input: EncryptedDocumentInput!\n  $documentKey: String\n) {\n  saveEncryptedDocument(input: $input, documentKey: $documentKey) {\n    id\n    accountRecovery {\n      available\n      enabled\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "d35d64c25b01c565bc1aec10af92c3fb";

export default node;
