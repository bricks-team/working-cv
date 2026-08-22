/**
 * @generated SignedSource<<d8fa9ede49a5cd9affa09a9cf51ea526>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DashboardEditorRotateCvShareTokenMutation$variables = Record<PropertyKey, never>;
export type DashboardEditorRotateCvShareTokenMutation$data = {
  readonly rotateCvShareToken: {
    readonly id: string;
    readonly shareToken: string | null | undefined;
  } | null | undefined;
};
export type DashboardEditorRotateCvShareTokenMutation = {
  response: DashboardEditorRotateCvShareTokenMutation$data;
  variables: DashboardEditorRotateCvShareTokenMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "Cv",
    "kind": "LinkedField",
    "name": "rotateCvShareToken",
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
        "kind": "ScalarField",
        "name": "shareToken",
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "DashboardEditorRotateCvShareTokenMutation",
    "selections": (v0/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "DashboardEditorRotateCvShareTokenMutation",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "ea6c02c3c6398570ed797522f96d5b75",
    "id": null,
    "metadata": {},
    "name": "DashboardEditorRotateCvShareTokenMutation",
    "operationKind": "mutation",
    "text": "mutation DashboardEditorRotateCvShareTokenMutation {\n  rotateCvShareToken {\n    id\n    shareToken\n  }\n}\n"
  }
};
})();

(node as any).hash = "e34df167ae70952827281584f64d6f2a";

export default node;
