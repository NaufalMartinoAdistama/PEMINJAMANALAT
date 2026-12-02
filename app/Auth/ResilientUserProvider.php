<?php

namespace App\Auth;

use Illuminate\Auth\EloquentUserProvider;
use Illuminate\Database\QueryException;

class ResilientUserProvider extends EloquentUserProvider
{
    /**
     * Retrieve a user by their unique identifier.
     * Falls back to the session recovery snapshot if the users table has been wiped.
     */
    public function retrieveById($identifier)
    {
        try {
            return parent::retrieveById($identifier);
        } catch (QueryException $e) {
            $recovery = session('wipe_recovery_admin');

            if (is_array($recovery) && ($recovery['id_user'] ?? null) == $identifier) {
                $model = $this->createModel();
                $model->forceFill($recovery);
                $model->exists = true;

                return $model;
            }

            return null;
        }
    }
}
