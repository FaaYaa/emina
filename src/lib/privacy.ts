export interface UserPrivacy {
  profilePrivate: boolean;
  listsPrivate: boolean;
  statsPrivate: boolean;
}

export function canViewProfileDetails(
  privacy: UserPrivacy,
  isSelf: boolean
): boolean {
  return isSelf || !privacy.profilePrivate;
}

export function canViewLists(privacy: UserPrivacy, isSelf: boolean): boolean {
  return isSelf || !privacy.listsPrivate;
}

export function canViewStats(privacy: UserPrivacy, isSelf: boolean): boolean {
  return isSelf || !privacy.statsPrivate;
}

export function canAccessProfile(isSelf: boolean, isFriend: boolean): boolean {
  return isSelf || isFriend;
}

export function getUserPrivacy(user: UserPrivacy): UserPrivacy {
  return {
    profilePrivate: user.profilePrivate,
    listsPrivate: user.listsPrivate,
    statsPrivate: user.statsPrivate,
  };
}
