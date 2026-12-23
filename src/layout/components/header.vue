<template>
  <el-icon class="ex-icon" @click="expandOrFoldSlider">
    <el-icon-expand v-if="setting.sideIsCollapse"></el-icon-expand>
    <el-icon-fold v-else></el-icon-fold>
  </el-icon>
  <div class="header-logo">
    <img :src="setting.logo" alt="" class="logo">
    <div class="title">{{ brandTitle }}</div>
  </div>
  <Setting></Setting>
</template>

<script>
  import { defineComponent, computed } from 'vue'
  import HeaderMenu from '@/layout/components/menu/index.vue'
  import Setting from '@/layout/components/setting/index.vue'
  import { useAppStore } from '@/store/app'
  import { useUserStore } from '@/store/user'
  import GTags from '@/layout/components/tags/index.vue'

  export default defineComponent({
    name: 'LayerHeader',
    created () {
    },
    components: { HeaderMenu, Setting, GTags },
    watch: {},
    setup (props) {
      const appStore = useAppStore()
      const userStore = useUserStore()
      const setting = computed(() => appStore.setting)
      // 顶栏固定显示品牌名 + 当前登录用户名。
      // 不使用 setting.title：它会被后端 admin 接口返回的 title 覆盖
      // （RUSTDESK_API_ADMIN_TITLE），写死在前端常量里会被盖掉。
      const brandTitle = computed(() => {
        const name = userStore.username || userStore.nickname
        return name ? `壹倍科技 · ${name}` : '壹倍科技'
      })
      const expandOrFoldSlider = () => {
        appStore.sideCollapse()
      }
      return {
        setting,
        brandTitle,
        expandOrFoldSlider,
      }
    },

  })
</script>

<style scoped lang="scss">
  .ex-icon {
    height: 100%;
    display: flex;
    align-items: center;
    margin-right: 10px;
    font-size: 16px;
    cursor: pointer;
  }

  .header-logo {
    display: flex;
    height: 100%;
    align-items: center;

    .title {
      display: block;
      margin-left: 10px;
    }

    .logo {
      display: block;
      width: 30px;
      height: 30px;
    }
  }


</style>
<style lang="scss">

</style>
