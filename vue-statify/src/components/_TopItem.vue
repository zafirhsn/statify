<template>


  <v-col>
    <p class="text-h5 font-weight-light headline">Top {{Uppercasetype}}</p>

    <v-list>
      <v-list-item class="center-list-item">
        <template v-slot:prepend v-if="images">
          <v-avatar rounded size="64" class="custom-avatar">
            <v-img :src="images"></v-img>
          </v-avatar>
        </template>

        <v-list-item-title class="center-list-content">
          {{Uppercasename}}
        </v-list-item-title>
      </v-list-item>
    </v-list>
    
  </v-col>

  
</template>


<script>

  export default {
    props: {
      images: String,
      name: String,
      type: String,
    },
    computed: {
      Uppercasetype() {
        return this.type[0].toUpperCase() + this.type.substring(1, this.type.length);
      },
      Uppercasename() {
        return this.name[0].toUpperCase() + this.name.substring(1, this.name.length);
      }
    } 
  }
</script>

<style scoped lang="scss">
  .custom-avatar {
      border-radius: 4px;
    }
    .center-list-item {
      justify-content: center;
    }
    .center-list-item :deep(.v-list-item__content) {
      flex: none;
    }
    .headline {
      text-decoration: none;
    }
</style>