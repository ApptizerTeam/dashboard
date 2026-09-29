import api from '@/services/api'

export interface MyProfile {
  id: string
  email: string
  full_name: string
  phone: string | null
  avatar_url: string | null
}

export async function getMyProfile(): Promise<MyProfile> {
  const { data } = await api.get<{ profile: MyProfile }>('/auth/me')
  return data.profile
}

export async function updateMyProfile(input: {
  full_name: string
  phone: string
}): Promise<MyProfile> {
  const { data } = await api.patch<{ profile: MyProfile }>('/auth/me', input)
  return data.profile
}

export async function uploadMyAvatar(image: Blob): Promise<MyProfile> {
  const { data } = await api.post<{ profile: MyProfile }>('/auth/me/avatar', image, {
    headers: { 'Content-Type': image.type || 'image/webp' },
  })
  return data.profile
}

export async function changeMyPassword(input: {
  current_password: string
  new_password: string
}): Promise<void> {
  await api.post('/auth/me/password', input)
}
