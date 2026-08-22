/**
 * @generated SignedSource<<73846734371f58201203d94bc3f5851e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PublicCvInput = {
  displayName?: string | null | undefined;
  headline?: string | null | undefined;
  location?: string | null | undefined;
  payload: string;
  publicUrlEnabled?: boolean | null | undefined;
  version: number;
};
export type useCvMutationsPublishMutation$variables = {
  input: PublicCvInput;
};
export type useCvMutationsPublishMutation$data = {
  readonly publishCv: {
    readonly id: string;
    readonly publicSnapshot: {
      readonly discoverable: boolean;
      readonly publicUrlEnabled: boolean;
    } | null | undefined;
    readonly shareToken: string | null | undefined;
  } | null | undefined;
};
export type useCvMutationsPublishMutation = {
  response: useCvMutationsPublishMutation$data;
  variables: useCvMutationsPublishMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      }
    ],
    "concreteType": "Cv",
    "kind": "LinkedField",
    "name": "publishCv",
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
    "name": "useCvMutationsPublishMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "useCvMutationsPublishMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "6d1181692892f53dad211e6836c9f2c2",
    "id": null,
    "metadata": {},
    "name": "useCvMutationsPublishMutation",
    "operationKind": "mutation",
    "text": "mutation useCvMutationsPublishMutation(\n  $input: PublicCvInput!\n) {\n  publishCv(input: $input) {\n    id\n    shareToken\n    publicSnapshot {\n      discoverable\n      publicUrlEnabled\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "dd50f86ca54e1b779e3bb1c864c842a3";

export default node;
