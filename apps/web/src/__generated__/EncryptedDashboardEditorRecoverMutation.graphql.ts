/**
 * @generated SignedSource<<aa23515d09dd7a6a9718640a725ebfc0>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type EncryptedDashboardEditorRecoverMutation$variables = Record<PropertyKey, never>;
export type EncryptedDashboardEditorRecoverMutation$data = {
  readonly recoverAccountKey: string | null | undefined;
};
export type EncryptedDashboardEditorRecoverMutation = {
  response: EncryptedDashboardEditorRecoverMutation$data;
  variables: EncryptedDashboardEditorRecoverMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "recoverAccountKey",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "EncryptedDashboardEditorRecoverMutation",
    "selections": (v0/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "EncryptedDashboardEditorRecoverMutation",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "01d62f760d33dfd0f6923225d10510d1",
    "id": null,
    "metadata": {},
    "name": "EncryptedDashboardEditorRecoverMutation",
    "operationKind": "mutation",
    "text": "mutation EncryptedDashboardEditorRecoverMutation {\n  recoverAccountKey\n}\n"
  }
};
})();

(node as any).hash = "1768cb7b66b78d286e4f2b8a8f03de32";

export default node;
