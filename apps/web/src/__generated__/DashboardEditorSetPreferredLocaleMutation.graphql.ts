/**
 * @generated SignedSource<<14f7e84b332594d12f1273025209e7e8>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DashboardEditorSetPreferredLocaleMutation$variables = {
  locale: string;
};
export type DashboardEditorSetPreferredLocaleMutation$data = {
  readonly setPreferredLocale: {
    readonly id: string;
    readonly preferredLocale: string | null | undefined;
  } | null | undefined;
};
export type DashboardEditorSetPreferredLocaleMutation = {
  response: DashboardEditorSetPreferredLocaleMutation$data;
  variables: DashboardEditorSetPreferredLocaleMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "locale"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "locale",
        "variableName": "locale"
      }
    ],
    "concreteType": "Cv",
    "kind": "LinkedField",
    "name": "setPreferredLocale",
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
        "name": "preferredLocale",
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
    "name": "DashboardEditorSetPreferredLocaleMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "DashboardEditorSetPreferredLocaleMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "a4cfcce26afc8096238912efbaf7650f",
    "id": null,
    "metadata": {},
    "name": "DashboardEditorSetPreferredLocaleMutation",
    "operationKind": "mutation",
    "text": "mutation DashboardEditorSetPreferredLocaleMutation(\n  $locale: String!\n) {\n  setPreferredLocale(locale: $locale) {\n    id\n    preferredLocale\n  }\n}\n"
  }
};
})();

(node as any).hash = "5fe52e01808b6a291cda516f3f2212c4";

export default node;
