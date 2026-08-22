/**
 * @generated SignedSource<<f89dbe97e4893237f0afb664a799844e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DashboardEditorSetCvPublicUrlMutation$variables = {
  enabled: boolean;
};
export type DashboardEditorSetCvPublicUrlMutation$data = {
  readonly setCvPublicUrl: {
    readonly id: string;
    readonly publicSnapshot: {
      readonly publicUrlEnabled: boolean;
    } | null | undefined;
  } | null | undefined;
};
export type DashboardEditorSetCvPublicUrlMutation = {
  response: DashboardEditorSetCvPublicUrlMutation$data;
  variables: DashboardEditorSetCvPublicUrlMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "enabled"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "enabled",
        "variableName": "enabled"
      }
    ],
    "concreteType": "Cv",
    "kind": "LinkedField",
    "name": "setCvPublicUrl",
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
    "name": "DashboardEditorSetCvPublicUrlMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "DashboardEditorSetCvPublicUrlMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "5d67feb4aa292559a026be2d96a78063",
    "id": null,
    "metadata": {},
    "name": "DashboardEditorSetCvPublicUrlMutation",
    "operationKind": "mutation",
    "text": "mutation DashboardEditorSetCvPublicUrlMutation(\n  $enabled: Boolean!\n) {\n  setCvPublicUrl(enabled: $enabled) {\n    id\n    publicSnapshot {\n      publicUrlEnabled\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "a003497ef167c1847f07924155ec8e34";

export default node;
