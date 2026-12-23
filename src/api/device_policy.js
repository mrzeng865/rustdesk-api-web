import request from '@/utils/request'

export function list (params) {
  return request({
    url: '/device_policy/list',
    params,
  })
}

export function save (data) {
  return request({
    url: '/device_policy/save',
    method: 'post',
    data,
  })
}

export function remove (data) {
  return request({
    url: '/device_policy/delete',
    method: 'post',
    data,
  })
}
