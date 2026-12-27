/**
 * @generated SignedSource<<09a188e5f1929ca5398fb689cbc92e4d>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type DashboardContent_viewer$data = {
  readonly document: {
    readonly payload: string;
    readonly revision: number;
    readonly version: number;
  } | null | undefined;
  readonly id: string;
  readonly preferredLocale: string | null | undefined;
  readonly publicSnapshot: {
    readonly discoverable: boolean;
    readonly documentRevision: number;
    readonly payload: string;
    readonly publicUrlEnabled: boolean;
  } | null | undefined;
  readonly publicationResumeId: string | null | undefined;
  readonly shareToken: string | null | undefined;
  readonly " $fragmentSpreads": FragmentRefs<"PublicationSource_viewer">;
  readonly " $fragmentType": "DashboardContent_viewer";
};
export type DashboardContent_viewer$key = {
  readonly " $data"?: DashboardContent_viewer$data;
  readonly " $fragmentSpreads": FragmentRefs<"DashboardContent_viewer">;
};

const node: ReaderFragment = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "payload",
  "storageKey": null
};
return {
  "argumentDefinitions": [
    {
      "defaultValue": null,
      "kind": "LocalArgument",
      "name": "resumeId"
    }
  ],
  "kind": "Fragment",
  "metadata": null,
  "name": "DashboardContent_viewer",
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "id",
      "storageKey": null
    },
    {
      "args": null,
      "kind": "FragmentSpread",
      "name": "PublicationSource_viewer"
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "publicationResumeId",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "preferredLocale",
      "storageKey": null
    },
    {
      "alias": null,
      "args": [
        {
          "kind": "Variable",
          "name": "resumeId",
          "variableName": "resumeId"
        }
      ],
      "concreteType": "CvDocument",
      "kind": "LinkedField",
      "name": "document",
      "plural": false,
      "selections": [
        (v0/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "revision",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "version",
          "storageKey": null
        }
      ],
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
        (v0/*:: as any*/),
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
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "shareToken",
      "storageKey": null
    }
  ],
  "type": "Cv",
  "abstractKey": null
};
})();

(node as any).hash = "816dea39f1746d9e90ee80f804066e70";

export default node;
