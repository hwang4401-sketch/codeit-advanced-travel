// String-ID candidate only. Never used to migrate the team database.
export const typeDefs = `
  enum ContentCategory { Event Place }
  enum PublicNuriType { Type1 Type2 Type3 Type4 Unknown }
  type ContentImage {
    id: String! imageUrl: String! thumbnailUrl: String publicNuriType: PublicNuriType! sortOrder: Int!
  }
  type ContentDetail {
    id: String! category: ContentCategory! titleKo: String! titleEn: String!
    regionEn: String overviewKo: String overviewEn: String address: String
    usageHoursKo: String usageHoursEn: String feeKo: String feeEn: String
    closedDaysKo: String closedDaysEn: String homepageUrl: String
    latitude: Float longitude: Float startDate: String endDate: String isPrivate: Boolean!
    viewCount: Int! images: [ContentImage!]!
  }
  type EventListItem {
    id: String! titleKo: String! titleEn: String! regionEn: String
    representativeImageUrl: String startDate: String! endDate: String isOngoing: Boolean!
  }
  type EventList { items: [EventListItem!]! nextCursor: String }
  type PlaceListItem {
    id: String! titleKo: String! titleEn: String! regionEn: String representativeImageUrl: String
  }
  type PlaceList { items: [PlaceListItem!]! nextCursor: String }
  type Query {
    events(search: String, areaCode: String, periodFrom: String, periodTo: String, limit: Int, cursor: String): EventList!
    places(search: String, areaCode: String, limit: Int, cursor: String): PlaceList!
    content(id: String!): ContentDetail
  }
`;
