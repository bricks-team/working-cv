/**
 * @generated SignedSource<<a7771d2d42658a7ca85f1e2a051a1928>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DashboardEditorSetCvDiscoverabilityMutation$variables = {
  discoverable: boolean;
};
export type DashboardEditorSetCvDiscoverabilityMutation$data = {
  readonly setCvDiscoverability: {
    readonly id: string;
  } | null | undefined;
};
export type DashboardEditorSetCvDiscoverabilityMutation = {
  response: DashboardEditorSetCvDiscoverabilityMutation$data;
  variables: DashboardEditorSetCvDiscoverabilityMutation$variables;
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
    "name": "DashboardEditorSetCvDiscoverabilityMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "DashboardEditorSetCvDiscoverabilityMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "92a49905ce3bc57475345654b701c9f4",
    "id": null,
    "metadata": {},
    "name": "DashboardEditorSetCvDiscoverabilityMutation",
    "operationKind": "mutation",
    "text": "mutation DashboardEditorSetCvDiscoverabilityMutation(\n  $discoverable: Boolean!\n) {\n  setCvDiscoverability(discoverable: $discoverable) {\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "ec0761919a4da7652aca6a1c01acf276";

export default node;
