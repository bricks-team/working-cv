/**
 * @generated SignedSource<<f0aaff8fcc1e72615206691f7f69e0e7>>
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
    readonly publicSnapshot: {
      readonly discoverable: boolean;
      readonly publicUrlEnabled: boolean;
    } | null | undefined;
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
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "PublicCv",
        "kind": "LinkedField",
        "name": "publicSnapshot",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "discoverable",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "publicUrlEnabled",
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
    "cacheID": "ac590621f58521de7c789d6e292535fb",
    "id": null,
    "metadata": {},
    "name": "DashboardEditorSetCvDiscoverabilityMutation",
    "operationKind": "mutation",
    "text": "mutation DashboardEditorSetCvDiscoverabilityMutation(\n  $discoverable: Boolean!\n) {\n  setCvDiscoverability(discoverable: $discoverable) {\n    id\n    publicSnapshot {\n      discoverable\n      publicUrlEnabled\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "c8a458b9f944626b564b474eb37a5fea";

export default node;
