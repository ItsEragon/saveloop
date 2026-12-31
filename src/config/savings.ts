import { getChallengeTemplate } from "./challenges";

export const initialChallenge = Object.freeze({
  originKey: "initial",
  defaultTemplateKey: "standard",
  defaultName: getChallengeTemplate("standard")!.defaultName,
  defaultCurrency: "INR",
  defaultTimezone: "Asia/Kolkata",
});
