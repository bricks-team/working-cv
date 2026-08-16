/**
 * @generated SignedSource<<b73ec23116a092929ea4c15de98eaac3>>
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
    readonly locale: string;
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
    "concreteType": "PreferredLocale",
    "kind": "LinkedField",
    "name": "setPreferredLocale",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "locale",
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
    "cacheID": "c87243dee35254ac9b8ad3a691155a46",
    "id": null,
    "metadata": {},
    "name": "DashboardEditorSetPreferredLocaleMutation",
    "operationKind": "mutation",
    "text": "mutation DashboardEditorSetPreferredLocaleMutation(\n  $locale: String!\n) {\n  setPreferredLocale(locale: $locale) {\n    locale\n  }\n}\n"
  }
};
})();

(node as any).hash = "49b1f26cc69efbc3cb4be2210b5672bc";

export default node;
