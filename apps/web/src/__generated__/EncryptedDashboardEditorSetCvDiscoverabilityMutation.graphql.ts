/**
 * @generated SignedSource<<01363c6cdec249e8f5230a1f28f9ebc4>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type EncryptedDashboardEditorSetCvDiscoverabilityMutation$variables = {
  discoverable: boolean;
};
export type EncryptedDashboardEditorSetCvDiscoverabilityMutation$data = {
  readonly setCvDiscoverability: {
    readonly id: string;
  } | null | undefined;
};
export type EncryptedDashboardEditorSetCvDiscoverabilityMutation = {
  response: EncryptedDashboardEditorSetCvDiscoverabilityMutation$data;
  variables: EncryptedDashboardEditorSetCvDiscoverabilityMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "discoverable"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "discoverable",
        "variableName": "discoverable"
      }
    ],
    "concreteType": "Cv",
    "kind": "LinkedField",
    "name": "setCvDiscoverability",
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
    "name": "EncryptedDashboardEditorSetCvDiscoverabilityMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "EncryptedDashboardEditorSetCvDiscoverabilityMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "2141423535640456c0c6cb83185c0c16",
    "id": null,
    "metadata": {},
    "name": "EncryptedDashboardEditorSetCvDiscoverabilityMutation",
    "operationKind": "mutation",
    "text": "mutation EncryptedDashboardEditorSetCvDiscoverabilityMutation(\n  $discoverable: Boolean!\n) {\n  setCvDiscoverability(discoverable: $discoverable) {\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "22ede057dd932b09a440e66138abe96b";

export default node;
