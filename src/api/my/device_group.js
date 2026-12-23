import request from '@/utils/request'

export function list (params) {
  return request({
    url: '/my/device_group/list',
    params,
  })
}
