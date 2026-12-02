import { graphql } from "react-relay";

export const createResumeMutation = graphql`
  mutation ResumeSelectorCreateMutation(
    $id: ID!
    $name: String!
    $locale: String!
    $copyFromId: ID
    $expectedRevision: Int
  ) {
    saveCvVariant(
      id: $id
      name: $name
      locale: $locale
      copyFromId: $copyFromId
      expectedRevision: $expectedRevision
    ) {
      id
      savedVersions {
        id
        name
      }
      document(resumeId: $id) {
        payload
        revision
        version
      }
    }
  }
`;
