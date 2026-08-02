/**
 * @generated SignedSource<<c7a1ea517e135fd086fd8378b28f23d4>>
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
    "cacheID": "4304f17da7f146f212b4f4ed2c81990b",
    "id": null,
    "metadata": {},
    "name": "EncryptedDashboardEditorInitializeRecoveryMutation",
    "operationKind": "mutation",
    "text": "mutation EncryptedDashboardEditorInitializeRecoveryMutation(\n  $documentKey: String!\n) {\n  enableAccountRecovery(documentKey: $documentKey) {\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "7e3bca3b504b6d16c97dbea280ff76fd";

export default node;
