/**
 * @generated SignedSource<<3f4ab97551f17f1e37afa0ba1e0746a5>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PublicCvInput = {
  expectedPublication?: PublicationStateInput | null | undefined;
  expectedRevision: number;
  publicUrlEnabled: boolean;
  resumeId?: string | null | undefined;
};
export type PublicationStateInput = {
  publicUrlEnabled: boolean;
  shareToken?: string | null | undefined;
};
export type useCvMutationsPublishMutation$variables = {
  input: PublicCvInput;
};
export type useCvMutationsPublishMutation$data = {
  readonly publishCv: {
    readonly id: string;
    readonly publicSnapshot: {
      readonly discoverable: boolean;
      readonly documentRevision: number;
      readonly payload: string;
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
            "name": "payload",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "documentRevision",
            "storageKey": null
          },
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
    "cacheID": "3ae344e6f83ad66aa0d5c4bdf5bf7002",
    "id": null,
    "metadata": {},
    "name": "useCvMutationsPublishMutation",
    "operationKind": "mutation",
    "text": "mutation useCvMutationsPublishMutation(\n  $input: PublicCvInput!\n) {\n  publishCv(input: $input) {\n    id\n    shareToken\n    publicSnapshot {\n      payload\n      documentRevision\n      discoverable\n      publicUrlEnabled\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "a4f057402664a1419c77d98eb00d7bd5";

export default node;
