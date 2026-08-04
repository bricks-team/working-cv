/**
 * @generated SignedSource<<925c8c12d43828570d0e96544c7f6c03>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type EncryptedDashboardEditorInitializeRecoveryMutation$variables = {
  documentKey: string;
};
export type EncryptedDashboardEditorInitializeRecoveryMutation$data = {
  readonly enableAccountRecovery: {
    readonly accountRecovery: {
      readonly available: boolean;
      readonly enabled: boolean;
    };
    readonly id: string;
  } | null | undefined;
};
export type EncryptedDashboardEditorInitializeRecoveryMutation = {
  response: EncryptedDashboardEditorInitializeRecoveryMutation$data;
  variables: EncryptedDashboardEditorInitializeRecoveryMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "documentKey"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "documentKey",
        "variableName": "documentKey"
      }
    ],
    "concreteType": "Cv",
    "kind": "LinkedField",
    "name": "enableAccountRecovery",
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
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "EncryptedDashboardEditorInitializeRecoveryMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "EncryptedDashboardEditorInitializeRecoveryMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "6cf6faac75ebf01b33dc6b768bfab562",
    "id": null,
    "metadata": {},
    "name": "EncryptedDashboardEditorInitializeRecoveryMutation",
    "operationKind": "mutation",
    "text": "mutation EncryptedDashboardEditorInitializeRecoveryMutation(\n  $documentKey: String!\n) {\n  enableAccountRecovery(documentKey: $documentKey) {\n    id\n    accountRecovery {\n      available\n      enabled\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "9cfe01fdb4b11b15c1303f49326b4176";

export default node;
