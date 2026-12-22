import { AxiosInstance } from "axios";

import ContactSegmentsApi from "./resources/ContactSegments";

export default class ContactSegmentsBaseAPI {
  public getList: ContactSegmentsApi["getList"];

  public get: ContactSegmentsApi["get"];

  public create: ContactSegmentsApi["create"];

  public update: ContactSegmentsApi["update"];

  public delete: ContactSegmentsApi["delete"];

  constructor(client: AxiosInstance, accountId: number) {
    const contactSegments = new ContactSegmentsApi(client, accountId);
    this.getList = contactSegments.getList.bind(contactSegments);
    this.get = contactSegments.get.bind(contactSegments);
    this.create = contactSegments.create.bind(contactSegments);
    this.update = contactSegments.update.bind(contactSegments);
    this.delete = contactSegments.delete.bind(contactSegments);
  }
}
