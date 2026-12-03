/**
 * @generated SignedSource<<dbbfe7f500941e3509056c2d4bac0ed3>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type PublicationSource_viewer$data = {
  readonly publicSnapshot: {
    readonly payload: string;
    readonly publicUrlEnabled: boolean;
  } | null | undefined;
  readonly publicationResumeId: string | null | undefined;
  readonly savedVersions: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
  }>;
  readonly shareToken: string | null | undefined;
  readonly " $fragmentType": "PublicationSource_viewer";
};
export type PublicationSource_viewer$key = {
  readonly " $data"?: PublicationSource_viewer$data;
  readonly " $fragmentSpreads": FragmentRefs<"PublicationSource_viewer">;
};

const node: ReaderFragment = {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "PublicationSource_viewer",
  "selections": [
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
      "concreteType": "CvVariant",
      "kind": "LinkedField",
      "name": "savedVersions",
      "plural": true,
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
          "name": "name",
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
          "name": "publicUrlEnabled",
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "type": "Cv",
  "abstractKey": null
};

(node as any).hash = "de8a2585fe728836fc6da61cf5eb9ee7";

export default node;
